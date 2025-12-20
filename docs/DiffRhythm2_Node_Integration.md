# DiffRhythm2: Node.js ↔ Python Integration Guide

**For**: Node.js tool interfacing with Python DiffRhythm2 inference
**Scenario**: Your screenshot shows the web UI; this guide covers the backend bridge

---

## PART A: PROMPT FORMAT SPECIFICATION

### A.1 Text Style Prompt

**What DiffRhythm2 Expects**:
The model accepts **descriptive natural language** style prompts, NOT structured keywords.

**Format Examples**:
```javascript
// ✅ GOOD - Descriptive, specific, multiple elements
const stylePrompts = [
  "Rock, melancholic, electric guitar with reverb, slow drums",
  "Jazz ballad, piano lead, soft saxophone, intimate mood",
  "Electronic ambient, synthesizers, ethereal pads, dreamy atmosphere",
  "Hip-hop, boom-bap beats, soulful samples, lo-fi aesthetic",
  "Classical orchestral, strings and brass, dramatic, cinematic scope"
];

// ❌ BAD - Vague, single words, unclear
const badPrompts = [
  "Rock",                    // Too generic
  "Good music",             // Meaningless
  "Sad",                    // Too minimal
  "Popular style"           // Ambiguous
];
```

---

## PART B: PYTHON BACKEND IMPLEMENTATION

### B.1 Minimal Python Wrapper

```python
# diffrhythm2_wrapper.py
import json
import sys
import torch
import numpy as np
import base64
import logging
from pathlib import Path
from typing import Optional, Dict, Any

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DiffRhythm2Wrapper:
    """
    Wrapper for DiffRhythm2 model inference
    Called from Node.js via subprocess
    """
    
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"Using device: {self.device}")
        
        # Lazy loading - import only when needed
        self._model = None
        self._vae = None
    
    def _load_models(self):
        """Load models on first use"""
        if self._model is not None:
            return
        
        try:
            # Import here to avoid overhead for non-inference calls
            from diffrhythm2.models import DiffusionTransformer, MusicVAE
            
            logger.info("Loading DiffRhythm2 models...")
            
            # Models auto-download from HuggingFace on first run
            self._model = DiffusionTransformer.from_pretrained(
                "ASLP-lab/DiffRhythm2",
                device=self.device
            )
            
            self._vae = MusicVAE.from_pretrained(
                "ASLP-lab/DiffRhythm2",
                device=self.device
            )
            
            logger.info("Models loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load models: {e}")
            raise
    
    def generate(self, request: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generate music from lyrics and style prompt
        
        Args:
            request: {
                "lyrics": str,
                "style_prompt": str,
                "duration": int (95 or 285),
                "num_inference_steps": int,
                "cfg_strength": float,
                "scheduler": str,
                "seed": int or null
            }
        
        Returns:
            {
                "status": "success" | "error",
                "audio": base64_encoded_wav (if success),
                "duration_seconds": float,
                "sample_rate": 48000,
                "generation_time_seconds": float,
                "error": str (if failure),
                "error_type": str (if failure)
            }
        """
        import time
        start_time = time.time()
        
        try:
            # Validate input
            lyrics = request.get("lyrics", "").strip()
            style_prompt = request.get("style_prompt", "").strip()
            
            if not lyrics or not style_prompt:
                raise ValueError("Missing required fields: lyrics and style_prompt")
            
            # Load models on first call
            self._load_models()
            
            # Set seed if provided
            if request.get("seed") is not None:
                torch.manual_seed(request["seed"])
                np.random.seed(request["seed"])
            
            # Generate audio
            logger.info(f"Generating music: duration={request.get('duration')}s")
            
            audio = self._generate_audio(
                lyrics=lyrics,
                style_prompt=style_prompt,
                duration=request.get("duration", 95),
                num_inference_steps=request.get("num_inference_steps", 128),
                cfg_strength=request.get("cfg_strength", 4.0),
                scheduler=request.get("scheduler", "midpoint")
            )
            
            # Convert to WAV bytes
            import soundfile as sf
            from io import BytesIO
            
            wav_buffer = BytesIO()
            sf.write(wav_buffer, audio, 48000, format='WAV')
            wav_bytes = wav_buffer.getvalue()
            
            # Encode as base64
            audio_b64 = base64.b64encode(wav_bytes).decode('utf-8')
            
            generation_time = time.time() - start_time
            
            return {
                "status": "success",
                "audio": audio_b64,
                "duration_seconds": len(audio) / 48000,
                "sample_rate": 48000,
                "generation_time_seconds": round(generation_time, 2)
            }
        
        except Exception as e:
            logger.error(f"Generation failed: {e}", exc_info=True)
            return {
                "status": "error",
                "error": str(e),
                "error_type": type(e).__name__,
                "generation_time_seconds": round(time.time() - start_time, 2)
            }
    
    def _generate_audio(self, lyrics: str, style_prompt: str, 
                       duration: int, num_inference_steps: int,
                       cfg_strength: float, scheduler: str) -> np.ndarray:
        """Internal audio generation logic"""
        # Tokenize inputs
        lyrics_tokens = self._model.tokenizer.encode(lyrics)
        style_tokens = self._model.style_encoder.encode(style_prompt)
        
        # Determine max frames based on duration
        # 48kHz, 5Hz VAE = 240 samples per frame
        max_frames = (duration * 48000) // 240
        
        # Initialize noise
        z0 = torch.randn(1, max_frames, self._model.latent_dim, device=self.device)
        
        # Inference with block flow matching
        with torch.no_grad():
            audio_latent = self._model.generate(
                lyrics=lyrics_tokens,
                style_prompt=style_tokens,
                z_init=z0,
                num_steps=num_inference_steps,
                cfg_strength=cfg_strength,
                scheduler=scheduler
            )
        
        # Decode with Music VAE
        audio = self._vae.decode(audio_latent)
        
        # Convert to numpy and ensure proper shape
        if isinstance(audio, torch.Tensor):
            audio = audio.cpu().numpy()
        
        # Flatten to 1D audio waveform
        if audio.ndim > 1:
            audio = audio.squeeze()
        
        return audio.astype(np.float32)

# Entry point for Node.js subprocess calls
if __name__ == "__main__":
    wrapper = DiffRhythm2Wrapper()
    
    # Read request from stdin
    request_json = sys.stdin.read()
    request = json.loads(request_json)
    
    # Generate
    result = wrapper.generate(request)
    
    # Output result as JSON
    print(json.dumps(result))
```

---

## PART C: NODE.JS INTEGRATION

### C.1 Express.js API Wrapper

```javascript
// diffrhythm2-api.js
const { spawn } = require('child_process');
const path = require('path');

class DiffRhythm2API {
  constructor(pythonEnvPath, pythonWrapperPath) {
    this.pythonEnvPath = pythonEnvPath;
    this.pythonWrapperPath = pythonWrapperPath;
    this.pythonExecutable = path.join(pythonEnvPath, 'bin', 'python');
    
    // Request queue for sequential processing
    this.requestQueue = [];
    this.isProcessing = false;
    this.timeout = 120000; // 2 minutes
  }
  
  async generate(params) {
    return new Promise((resolve, reject) => {
      // Add to queue
      this.requestQueue.push({ params, resolve, reject });
      
      // Process queue
      this._processQueue();
    });
  }
  
  async _processQueue() {
    if (this.isProcessing || this.requestQueue.length === 0) {
      return;
    }
    
    this.isProcessing = true;
    const { params, resolve, reject } = this.requestQueue.shift();
    
    try {
      const result = await this._callPythonInference(params);
      resolve(result);
    } catch (error) {
      reject(error);
    } finally {
      this.isProcessing = false;
      
      // Process next item in queue
      if (this.requestQueue.length > 0) {
        setImmediate(() => this._processQueue());
      }
    }
  }
  
  _callPythonInference(params) {
    return new Promise((resolve, reject) => {
      const requestJson = JSON.stringify(params);
      
      const pythonProcess = spawn(this.pythonExecutable, [
        this.pythonWrapperPath
      ], {
        timeout: this.timeout,
        maxBuffer: 10 * 1024 * 1024 // 10MB for audio data
      });
      
      let stdout = '';
      let stderr = '';
      
      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });
      
      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
        console.error('[DiffRhythm2 stderr]', data.toString());
      });
      
      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Python process exited with code ${code}: ${stderr}`));
          return;
        }
        
        try {
          const result = JSON.parse(stdout);
          resolve(result);
        } catch (error) {
          reject(new Error(`Failed to parse Python response: ${error.message}`));
        }
      });
      
      pythonProcess.on('error', (error) => {
        reject(new Error(`Python process error: ${error.message}`));
      });
      
      // Send request to Python process
      pythonProcess.stdin.write(requestJson);
      pythonProcess.stdin.end();
    });
  }
}

module.exports = DiffRhythm2API;
```

### C.2 Express Route Handler

```javascript
// routes/generate.js
const express = require('express');
const router = express.Router();
const DiffRhythm2API = require('../diffrhythm2-api');

const diffrhythm2 = new DiffRhythm2API(
  '/path/to/diffrhythm2_env',
  '/path/to/diffrhythm2_wrapper.py'
);

// POST /api/generate
router.post('/generate', async (req, res) => {
  try {
    const { lyrics, stylePrompt, duration, numSteps, cfgStrength, scheduler } = req.body;
    
    // Validation
    if (!lyrics || !stylePrompt) {
      return res.status(400).json({
        error: 'Missing required fields: lyrics, stylePrompt'
      });
    }
    
    // Prepare request
    const generationParams = {
      lyrics,
      style_prompt: stylePrompt,
      duration: duration || 95,
      num_inference_steps: numSteps || 128,
      cfg_strength: cfgStrength || 4.0,
      scheduler: scheduler || 'midpoint'
    };
    
    // Call Python backend
    console.log('🎵 Starting generation...');
    const startTime = Date.now();
    
    const result = await diffrhythm2.generate(generationParams);
    
    if (result.status === 'error') {
      return res.status(500).json({
        error: result.error,
        errorType: result.error_type
      });
    }
    
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✅ Generation complete in ${elapsed}s`);
    
    // Return audio as base64
    res.json({
      status: 'success',
      audio: result.audio,
      durationSeconds: result.duration_seconds,
      sampleRate: result.sample_rate,
      generationTimeSeconds: result.generation_time_seconds,
      totalTimeSeconds: elapsed
    });
    
  } catch (error) {
    console.error('❌ Generation failed:', error.message);
    res.status(500).json({
      error: error.message,
      status: 'failed'
    });
  }
});

// POST /api/validate
router.post('/validate', (req, res) => {
  const { lyrics, stylePrompt } = req.body;
  const errors = [];
  
  // Validate lyrics
  if (!lyrics || lyrics.trim().length === 0) {
    errors.push('Lyrics are required');
  } else if (!lyrics.match(/\[verse\]|\[chorus\]/i)) {
    errors.push('Lyrics must include [verse] or [chorus] markers');
  }
  
  // Validate style prompt
  if (!stylePrompt || stylePrompt.trim().length < 10) {
    errors.push('Style prompt must be at least 10 characters');
  }
  
  if (errors.length > 0) {
    return res.status(400).json({ valid: false, errors });
  }
  
  res.json({ valid: true, errors: [] });
});

module.exports = router;
```

---

## PART D: DEPLOYMENT CHECKLIST

- [ ] Python 3.10 environment isolated
- [ ] espeak-ng system library installed
- [ ] DiffRhythm2 models downloaded and cached
- [ ] Node.js process timeout set to 120+ seconds
- [ ] GPU memory monitoring
- [ ] Request queue implemented
- [ ] Error handling for CUDA OOM and timeouts
- [ ] Logging configured
- [ ] Audio base64 encoding working
- [ ] WAV output format validation

---

**Document Version**: 1.0  
**Last Updated**: 2025-12-20  
**Compatibility**: DiffRhythm2 October 2025, Node.js 16+, Python 3.10