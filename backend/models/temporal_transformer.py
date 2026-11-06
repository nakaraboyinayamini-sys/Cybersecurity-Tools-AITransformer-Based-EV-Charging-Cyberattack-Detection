"""
NEXUS GUARD v2.0 — Temporal Transformer-X
Sequence-based cyber attack classifier for time-series EV charging telemetry.

Instead of classifying single records, Temporal Transformer-X ingests sliding
windows of telemetry (sequence_length x 16 features) and detects attack
patterns that evolve over time — e.g., slow credential stuffing, gradual
data tampering, or multi-stage malware command sequences.
"""

import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Tuple, Dict, Any, Optional

from backend.config import FEATURE_COLUMNS, ATTACK_CLASSES


class TemporalFeatureTokenizer(nn.Module):
    """
    Projects each timestep's feature vector into an embedding token,
    then adds temporal positional encodings so the model understands
    the order of events within the window.
    """

    def __init__(self, num_features: int, d_model: int, max_seq_len: int = 64):
        super().__init__()
        self.num_features = num_features
        self.d_model = d_model
        # Per-feature linear projection (shared across timesteps)
        self.feature_projections = nn.ModuleList([
            nn.Linear(1, d_model // num_features) for _ in range(num_features)
        ])
        # Temporal positional encoding
        self.pos_encoding = nn.Parameter(torch.randn(1, max_seq_len, d_model) * 0.02)
        # CLS token for sequence-level classification
        self.cls_token = nn.Parameter(torch.randn(1, 1, d_model) * 0.02)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        x: (batch_size, seq_len, num_features)
        Returns: (batch_size, seq_len + 1, d_model)
        """
        batch_size, seq_len, num_features = x.shape

        # Project each feature independently, then concatenate
        tokens = []
        for i in range(num_features):
            feat_i = x[:, :, i:i+1]  # (batch, seq_len, 1)
            token_i = self.feature_projections[i](feat_i)  # (batch, seq_len, d_model//n)
            tokens.append(token_i)

        # Concatenate along feature dim: (batch, seq_len, d_model)
        seq_tokens = torch.cat(tokens, dim=-1)

        # Prepend CLS token
        cls_tokens = self.cls_token.expand(batch_size, -1, -1)  # (batch, 1, d_model)
        full_seq = torch.cat([cls_tokens, seq_tokens], dim=1)  # (batch, seq_len+1, d_model)

        # Add temporal positional encoding (slice to actual seq_len+1)
        full_seq = full_seq + self.pos_encoding[:, : full_seq.size(1), :]
        return full_seq


class TemporalTransformerEncoder(nn.Module):
    """Transformer encoder block that returns attention weights for explainability."""

    def __init__(self, d_model: int, nhead: int, dim_feedforward: int, dropout: float = 0.1):
        super().__init__()
        self.self_attn = nn.MultiheadAttention(d_model, nhead, dropout=dropout, batch_first=True)
        self.linear1 = nn.Linear(d_model, dim_feedforward)
        self.dropout = nn.Dropout(dropout)
        self.linear2 = nn.Linear(dim_feedforward, d_model)

        self.norm1 = nn.LayerNorm(d_model)
        self.norm2 = nn.LayerNorm(d_model)
        self.dropout1 = nn.Dropout(dropout)
        self.dropout2 = nn.Dropout(dropout)
        self.activation = nn.GELU()

    def forward(self, src: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        src2, attn_weights = self.self_attn(src, src, src, need_weights=True, average_attn_weights=True)
        src = src + self.dropout1(src2)
        src = self.norm1(src)

        src2 = self.linear2(self.dropout(self.activation(self.linear1(src))))
        src = src + self.dropout2(src2)
        src = self.norm2(src)
        return src, attn_weights


class TemporalTransformerX(nn.Module):
    """
    Temporal Transformer-X for sequence-based EV charging cyber attack detection.

    Input:  (batch_size, seq_len, num_features)  — a sliding window of telemetry
    Output: (batch_size, num_classes) logits + CLS attention weights
    """

    def __init__(
        self,
        num_features: int = len(FEATURE_COLUMNS),
        d_model: int = 64,
        nhead: int = 8,
        num_layers: int = 3,
        dim_feedforward: int = 256,
        num_classes: int = len(ATTACK_CLASSES),
        max_seq_len: int = 64,
        dropout: float = 0.1,
    ):
        super().__init__()
        self.num_features = num_features
        self.d_model = d_model
        self.num_classes = num_classes
        self.max_seq_len = max_seq_len

        # 1. Temporal Feature Tokenizer
        self.tokenizer = TemporalFeatureTokenizer(num_features, d_model, max_seq_len)

        # 2. Transformer Encoder Layers
        self.layers = nn.ModuleList([
            TemporalTransformerEncoder(d_model, nhead, dim_feedforward, dropout)
            for _ in range(num_layers)
        ])

        # 3. Temporal pooling + classification head
        self.head = nn.Sequential(
            nn.LayerNorm(d_model),
            nn.Linear(d_model, 128),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(64, num_classes),
        )

    def forward(
        self,
        x: torch.Tensor,
        return_attention: bool = True,
    ) -> Tuple[torch.Tensor, Optional[torch.Tensor]]:
        """
        x: (batch_size, seq_len, num_features)
        Returns:
            logits: (batch_size, num_classes)
            cls_attention: (batch_size, seq_len) attention from CLS to each timestep
        """
        tokens = self.tokenizer(x)  # (batch, seq_len+1, d_model)

        last_attn = None
        for layer in self.layers:
            tokens, last_attn = layer(tokens)

        # CLS token representation
        cls_rep = tokens[:, 0, :]  # (batch, d_model)
        logits = self.head(cls_rep)  # (batch, num_classes)

        # Extract CLS-to-timestep attention from last layer
        cls_attention = None
        if return_attention and last_attn is not None:
            # last_attn: (batch, seq_len+1, seq_len+1)
            # Row 0 = CLS attends to all tokens including itself
            cls_attention = last_attn[:, 0, 1:]  # (batch, seq_len)

        return logits, cls_attention

    def predict_sequence(
        self,
        sequence_tensor: torch.Tensor,
    ) -> Dict[str, Any]:
        """
        Single sequence inference with probabilities and temporal attention.
        sequence_tensor: (seq_len, num_features) or (1, seq_len, num_features)
        """
        self.eval()
        with torch.no_grad():
            if sequence_tensor.dim() == 2:
                sequence_tensor = sequence_tensor.unsqueeze(0)
            logits, attention = self.forward(sequence_tensor, return_attention=True)
            probs = F.softmax(logits, dim=-1).squeeze(0).cpu().numpy()
            pred_idx = int(probs.argmax())
            confidence = float(probs[pred_idx] * 100.0)

            attn_weights = None
            if attention is not None:
                attn = attention.squeeze(0).cpu().numpy()
                attn_sum = float(attn.sum())
                if attn_sum > 0:
                    attn_weights = (attn / attn_sum) * 100.0
                else:
                    attn_weights = attn

            return {
                "predicted_index": pred_idx,
                "predicted_label": ATTACK_CLASSES[pred_idx],
                "confidence": round(confidence, 2),
                "probabilities": {
                    ATTACK_CLASSES[i]: round(float(probs[i] * 100.0), 2)
                    for i in range(len(ATTACK_CLASSES))
                },
                "temporal_attention": (
                    [round(float(w), 2) for w in attn_weights]
                    if attn_weights is not None else None
                ),
            }


# Global model instance for the temporal pipeline
_temporal_model: Optional[TemporalTransformerX] = None


def get_temporal_model() -> Optional[TemporalTransformerX]:
    """Lazy-load the Temporal Transformer-X model."""
    global _temporal_model
    if _temporal_model is None:
        _temporal_model = TemporalTransformerX()
    return _temporal_model


def load_temporal_weights(path: str) -> bool:
    """Load trained weights into the temporal model if available."""
    from pathlib import Path
    import os

    p = Path(path)
    if not p.exists():
        return False
    try:
        model = get_temporal_model()
        model.load_state_dict(torch.load(str(p), map_location=torch.device("cpu")))
        model.eval()
        return True
    except Exception as e:
        print(f"Error loading temporal weights: {e}")
        return False
