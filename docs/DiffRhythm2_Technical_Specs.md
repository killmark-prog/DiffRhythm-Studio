# DiffRhythm 2: Technical Specifications for Python Integration

**Source**: Academic Paper & GitHub Repository (ASLP-lab/DiffRhythm2, Xiaomi Research)
**Last Updated**: October 2025
**Relevant for**: Node.js ↔ Python Bridge Implementation

---

## 1. INPUT SPECIFICATION

### 1.1 Text Style Prompt Format

**Field**: `style_prompt` (string)
**Type**: Descriptive text format
**Examples from official UI**:
```
"Rock, Melancholic, Drums, Bass, Guitar"
"Pop, upbeat, full band arrangement"
"Jazz ballad, piano and saxophone, slow tempo, romantic mood"
"Electronic, ambient, dreamy, ethereal atmosphere"
```

**Effective Prompt Engineering**:
- **Be specific & descriptive** - Include genre, mood, instruments, tempo
- **Separate with commas** - Structure as: `[Genre], [Mood], [Instruments], [Tempo]`
- **Avoid vague terms** - ❌ "good music", "nice song" → ✅ "indie rock with reverb guitar"
- **Instrument specificity** - Name actual instruments rather than generic "full band"

### 1.2 Lyrics Input Format

**Field**: `lyrics` (string)
**Structure**: Raw lyrics with optional section markers

**Format**:
```
[verse]
Line 1
Line 2
...

[chorus]
Chorus line 1
Chorus line 2
...

[verse]
Second verse...
```

**Section Types Supported**:
- `[verse]` - Verse sections
- `[chorus]` - Chorus sections  
- `[start]` - Song start marker
- Other structural tags may be supported

**Important Notes**:
- **No timestamps required** - Unlike DiffRhythm 1, DiffRhythm 2 doesn't need `[HH:MM.SS]` format
- **Plain text** - Clean, readable lyrics without additional markup
- **Language support** - English and Chinese with high fidelity
- **Length** - Supports up to 210 seconds (3.5 minutes) of music

---

## 2. ARCHITECTURE OVERVIEW

### 2.1 Core Components

```
INPUT (Lyrics + Style Prompt)
       ↓
[Diffusion Transformer with Block Flow Matching]
       ↓
[Music VAE Decoder (5Hz compression)]
       ↓
OUTPUT (48kHz WAV audio)
```

### 2.2 Model Specifications

| Component | Specification |
|-----------|---------------|
| **Model Type** | Semi-autoregressive Diffusion Transformer |
| **Total Size** | ~1B parameters |
| **Music VAE** | ~170M parameters |
| **Frame Rate** | 5Hz (2-second blocks) |
| **Block Size** | 10 frames = 2 seconds |
| **Max Song Length** | 210 seconds (3.5 minutes) |
| **Output Sample Rate** | 48kHz |
| **Input Sample Rate** | 24kHz |
| **Compression Ratio** | 4800× during encoding |

### 2.3 Block Flow Matching Explanation

**Key Innovation**: Semi-autoregressive generation (not pure diffusion)

```
Z = {z₁, z₂, z₃, ..., zₖ}  where k = ⌈total_length / block_size⌉
    ↓ ↓ ↓        ↓
    Non-autoregressive generation within each block
    BUT autoregressive dependencies between blocks
```

**For Your Integration**:
- **Generate block-by-block** - 2-second chunks sequentially
- **Cache previous blocks** - Each block needs context of all previous blocks
- **KV Cache optimization** - Inference uses cached attention for speed
- **Variable length** - Song ends when model generates EOP (End-of-Prediction) frame

---

## 3. PYTHON INFERENCE IMPLEMENTATION

### 3.1 Required Environment

```bash
# System dependencies
sudo apt-get install espeak-ng  # For phoneme handling

# Python version: 3.10+ (note: has dependency conflicts with 3.11+)
# Recommendation: Use Python 3.10 or create isolated venv

# Core packages (from requirements.txt)
pip install torch torchaudio
pip install transformers
pip install diffusers
pip install numpy scipy
```

### 3.2 Inference Speed

**Real-time Factor (RTF)**: 0.213 on RTX 4090
- 25.6 seconds to generate 2-minute song
- 128 inference steps (configurable)

---

## 4. NODE.JS ↔ PYTHON BRIDGE SPECIFICATION

### 4.1 Expected API Contract

**Node.js → Python Call**:
```json
{
  "lyrics": "[verse]\nLine 1\nLine 2\n\n[chorus]\nChorus...",
  "style_prompt": "Rock, melancholic, electric guitar, slow tempo",
  "reference_audio": null,
  "duration": 95,
  "num_inference_steps": 128,
  "cfg_strength": 4.0,
  "scheduler": "midpoint",
  "seed": 42
}
```

**Python → Node.js Response**:
```json
{
  "status": "success",
  "audio": "base64_encoded_wav_data",
  "duration_seconds": 94.2,
  "sample_rate": 48000,
  "generation_time_seconds": 25.6,
  "model_info": {
    "total_steps": 128,
    "cfg_strength": 4.0,
    "scheduler": "midpoint"
  }
}
```

---

## 5. PARAMETER TUNING

### 5.1 `num_inference_steps`

**Default**: 128 steps
**Range**: 32-256

| Steps | Quality | Speed | Use Case |
|-------|---------|-------|----------|
| 32 | Good | Fast (8s) | Quick demos, low latency |
| 64 | Very Good | Moderate (15s) | Balanced |
| 128 | Excellent | Standard (25s) | Production quality |
| 256 | Maximum | Slow (50s) | High-fidelity requirements |

**Recommendation for Node.js**: Start with 64-96 for balance

### 5.2 `cfg_strength`

**Default**: 4.0
**Range**: 1.0-7.5

| Value | Effect |
|-------|--------|
| 1.0 | Less adherence to style prompt, more creative |
| 4.0 | **Balanced** - good style fidelity + creativity |
| 7.5+ | Strong style control, potentially less diverse |

### 5.3 `scheduler`

**Critical Note from Latest Findings**:
- ❌ **Euler scheduler** - Produces distortion artifacts in many cases
- ✅ **Midpoint scheduler** - **Use this by default**
- ✅ **RK4** - High quality but slower
- ✅ **Implicit Adams** - Stable alternative

---

## 6. EVALUATION METRICS

**These metrics help understand model capabilities**:

| Metric | What It Measures | DiffRhythm2 Score |
|--------|-----------------|-------------------|
| **PER** | Phoneme Error Rate (lyric accuracy) | 0.13 ↓ (lower better) |
| **Mulan-T** | Style prompt similarity | 0.40 ↑ (higher better) |
| **Mulan-A** | Audio style similarity | 0.75 ↑ |
| **SongEval** | Music quality (coherence, musicality) | 3.89-4.10 ↑ |
| **Audio Aesthetics** | Production quality | 7.48-7.59 ↑ |

**Implications for Your Use Case**:
- ✅ Excellent lyric alignment (PER 0.13 vs 0.27-0.28 for others)
- ✅ Strong text style understanding (Mulan-T 0.40 - best open-source)
- ⚠️ Slightly weaker on audio reference styles (Mulan-A 0.75)

---

**Document Version**: 1.0  
**DiffRhythm2 Version**: October 2025 (Paper v2)  
**Last Verified**: 2025-12-20