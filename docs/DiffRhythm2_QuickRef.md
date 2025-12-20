# DiffRhythm2: Quick Reference & Implementation Guide

**Status**: Complete working documentation  
**For**: Building Node.js ↔ Python integration  
**Updated**: December 20, 2025

---

## 📚 YOUR DOCUMENTS

You now have 3 comprehensive markdown files (plus this summary):

1. **DiffRhythm2_Technical_Specs.md** - Architecture & technical details
2. **DiffRhythm2_Node_Integration.md** - Ready-to-use code templates
3. **DiffRhythm2_Prompting.md** - Prompt engineering guide
4. **DiffRhythm2_QuickRef.md** - This file (quick reference)

---

## 🎯 KEY INSIGHT: What's Different from DiffRhythm1

Your screenshot shows **DiffRhythm2**. Critical difference:

```
DiffRhythm 1: Requires [HH:MM.SS] timestamps in lyrics
DiffRhythm 2: ❌ NO timestamps needed!
              ✅ Use [verse]/[chorus] markers instead
```

This is the **biggest change** in your integration!

---

## 📋 INTEGRATION QUICK START (4-6 Hours)

### Hour 1: Read & Understand
```
1. Read: Technical_Specs.md (sections 1-3)
   - Understand prompt format
   - Understand model architecture
   - Review parameter specs

2. Time: ~45 minutes
```

### Hour 2: Set Up Python
```
1. Create Python 3.10 venv
2. Install system dependency: `espeak-ng`
3. Copy Python wrapper code from Node_Integration.md §B.1
4. Test inference locally

5. Time: ~45 minutes
```

### Hour 3: Build Node.js Bridge
```
1. Copy Express route handlers from Node_Integration.md §C.2
2. Implement request queue (sequential processing)
3. Add timeout handling (120+ seconds)
4. Wire up subprocess communication

5. Time: ~60 minutes
```

### Hour 4: Test & Optimize
```
1. Test with sample lyrics + prompts
2. Use examples from Prompting.md §5
3. Iterate prompt quality
4. Verify audio output format

5. Time: ~30 minutes
```

**Total**: 4-5 hours to working prototype

---

## 🚀 CRITICAL SUCCESS FACTORS

### 1. Scheduler Selection (⚠️ CRITICAL)
```javascript
// ❌ WRONG - Causes audio distortion
scheduler: "euler"

// ✅ CORRECT - Use this
scheduler: "midpoint"
```

### 2. Lyrics Format
```javascript
// ❌ WRONG - Keep timestamps from screenshot
const lyrics = "[00:00.00] Verse starts...";

// ✅ CORRECT - Strip timestamps, use markers
const lyrics = "[verse]\nVerse starts...";
```

### 3. Sequential Processing
```javascript
// ❌ WRONG - GPU OOM
await Promise.all([
  generate(prompt1),
  generate(prompt2)
]);

// ✅ CORRECT - Queue requests
requestQueue.add(prompt1);
requestQueue.add(prompt2);
// Process one at a time
```

### 4. Timeout Setting
```javascript
// ❌ WRONG - Too short
timeout: 30000  // 30 seconds

// ✅ CORRECT
timeout: 120000  // 120 seconds (generation takes 25-30s)
```

### 5. Prompt Specificity
```javascript
// ❌ WRONG - Too vague
"Rock"

// ✅ CORRECT - Descriptive
"Melancholic rock with electric guitars, slow tempo, warm production"
```

---

## 📊 PARAMETERS REFERENCE

### Inference Steps
```
| Value | Speed | Quality | Best For |
|-------|-------|---------|----------|
| 64    | Fast  | Good    | Quick demos |
| 128   | Normal| Excellent | Production ✅ |
| 256   | Slow  | Maximum | High-fidelity |
```

### CFG Strength (Style Guidance)
```
| Value | Effect |
|-------|--------|
| 1.0   | More creative, less style adherence |
| 4.0   | Balanced (recommended) ✅ |
| 7.5+  | Strong style control, less diverse |
```

### Scheduler
```
✅ "midpoint"  - Recommended, no distortion
⚠️ "euler"     - Avoid (causes distortion)
✓ "rk4"        - Good, slower
✓ "implicit"   - Stable alternative
```

---

## 🎵 PROMPT QUICK RECIPES

### Happy/Upbeat
```
"Upbeat pop with bright synthesizers, catchy melody,
joyful vocals, feel-good energy"
```

### Sad/Melancholic
```
"Melancholic ballad with intimate vocals, piano,
wistful melody, bittersweet emotional depth"
```

### Dark/Intense
```
"Dark electronic with ominous drones, heavy bass,
aggressive percussion, unsettling intensity"
```

### Ambient/Peaceful
```
"Ambient meditation with flowing synthesizers,
nature sounds, peaceful and tranquil atmosphere"
```

### Professional Quality
```
"Jazz fusion, live instrumentation, complex chords,
professional studio production, sophisticated arrangement"
```

---

## ⚙️ IMPLEMENTATION CHECKLIST

### Phase 1: Environment (1-2 hours)
- [ ] Create Python 3.10 venv
- [ ] Install `espeak-ng` (system library)
- [ ] Install Python dependencies
- [ ] Verify GPU/CUDA setup
- [ ] Test models download from HuggingFace

### Phase 2: Python Backend (1-2 hours)
- [ ] Copy DiffRhythm2Wrapper class
- [ ] Implement inference method
- [ ] Test standalone inference
- [ ] Verify 48kHz WAV output
- [ ] Implement error handling

### Phase 3: Node.js Integration (1-2 hours)
- [ ] Copy Express routes
- [ ] Implement subprocess spawner
- [ ] Add request queue
- [ ] Set timeout to 120+ seconds
- [ ] Test end-to-end

### Phase 4: Optimization (1 hour)
- [ ] Validate prompts on Node side
- [ ] Test multiple prompt variations
- [ ] Benchmark performance
- [ ] Implement logging

### Phase 5: Deployment (1+ hour)
- [ ] Set up error monitoring
- [ ] Configure logging
- [ ] Test edge cases
- [ ] Performance benchmarking
- [ ] Production hardening

---

## 🔧 EXPECTED PERFORMANCE

### Generation Speed
```
Hardware: RTX 4090
Duration: 2 minutes (95 seconds)
Steps: 128
Time: 25-26 seconds (RTF = 0.21)

Your System:
- Modern GPU (RTX 4080+): 20-30 seconds/song
- Older GPU (RTX 3080): 30-45 seconds/song
- CPU only: 3-5 minutes/song (not recommended)
```

### Memory Requirements
```
GPU VRAM: 12-16GB during inference
System RAM: 32GB+ recommended
Storage: 50GB for cached models
```

### Throughput
```
Single GPU: ~40-50 songs per hour (sequential)
Don't parallelize (GPU OOM errors)
Use request queue for concurrent API calls
```

---

## 🐛 COMMON ERRORS & FIXES

| Error | Cause | Solution |
|-------|-------|----------|
| CUDA out of memory | GPU too small | Reduce steps or use CPU |
| Invalid lyrics format | Missing markers | Add `[verse]`/`[chorus]` |
| Timeout | >120 seconds | Reduce `num_inference_steps` |
| Audio distortion | Wrong scheduler | Change to "midpoint" |
| "Model not found" | Download failed | Check internet, retry |
| Vague style output | Poor prompt | Be more specific & detailed |

---

## 📖 WHICH DOCUMENT TO READ?

### "How do I format the prompt?"
→ Prompting.md §1-3

### "What's the API contract?"
→ Node_Integration.md §B, §C

### "Why does it sound distorted?"
→ Node_Integration.md §B.3 (scheduler selection)

### "Can I run multiple songs at once?"
→ Technical_Specs.md (No - use request queue)

### "What are good example prompts?"
→ Prompting.md §5

### "How fast should it be?"
→ Technical_Specs.md §2.3 (25-30 seconds expected)

### "What's different from DiffRhythm1?"
→ This document (section 1)

---

## 🎯 YOUR IMPLEMENTATION PROFILE

Based on your background:
- **Advanced Python/Node.js developer** ✅
- **Familiar with AI/ML tools** ✅
- **Audio processing experience** ✅
- **Comfortable with subprocess communication** ✅

**Estimated difficulty**: MODERATE (4-6 hours to working version)

**Focus areas**:
1. Prompt engineering (biggest impact on quality)
2. Request queue design (prevents GPU conflicts)
3. Error handling (graceful CUDA/timeout handling)

---

## 💡 PRO TIPS

### Tip 1: Prompt Iteration
```
Don't expect perfection first try.
A/B test prompts with same seed.
Iterate: basic → detailed → optimized
```

### Tip 2: Error Handling
```
GPU OOM? → Reduce steps
Timeout? → Increase timeout
Distortion? → Change scheduler to "midpoint"
```

### Tip 3: Performance
```
Cache models (auto-downloaded)
Pre-validate prompts (save API calls)
Queue requests (prevent GPU conflicts)
Monitor GPU memory
```

### Tip 4: Quality
```
Specific prompts = better results
50-150 characters = sweet spot
Multiple mood/tone descriptors = stronger style adherence
```

---

## 🔗 REFERENCE LINKS

**Official**:
- GitHub: https://github.com/ASLP-lab/DiffRhythm2
- HuggingFace: https://huggingface.co/ASLP-lab/DiffRhythm2
- Paper: https://arxiv.org/abs/2510.22950

**Your Resources**:
- Technical_Specs.md - Architecture details
- Node_Integration.md - Code templates
- Prompting.md - Prompt engineering
- This file - Quick reference

---

## ✅ SUCCESS CHECKLIST

Your tool is ready when:

- [ ] Accepts lyrics with `[verse]`/`[chorus]` markers
- [ ] Accepts descriptive style prompts
- [ ] Calls Python backend successfully
- [ ] Returns 48kHz WAV audio
- [ ] Handles errors gracefully
- [ ] Generates in 25-30 seconds
- [ ] Processes requests sequentially
- [ ] Has logging & monitoring
- [ ] Playable in browser
- [ ] Production-ready

---

## 📞 QUICK Q&A

**Q: How do I format lyrics?**  
A: Use `[verse]` and `[chorus]` markers. NO timestamps needed.

**Q: What scheduler should I use?**  
A: "midpoint" (NOT "euler" - causes distortion)

**Q: How long does generation take?**  
A: 25-30 seconds for a 2-minute song (expected)

**Q: Can I parallelize?**  
A: No. Use request queue for concurrent API calls.

**Q: How specific should prompts be?**  
A: 50-150 characters, include: genre + mood + instruments

**Q: What GPU do I need?**  
A: 12GB+ VRAM (RTX 4080 or equivalent)

**Q: What's new in DiffRhythm2?**  
A: No timestamps! Use section markers instead.

---

## 🎉 YOU'RE READY!

You have everything needed:
- ✅ Technical specifications
- ✅ Ready-to-copy code templates
- ✅ Prompt engineering guide
- ✅ Quick reference

**Next step**: Start with Technical_Specs.md (20 minutes), then copy code from Node_Integration.md and build!

Good luck! 🎵

---

**Document Version**: 1.0  
**Created**: December 20, 2025  
**Compatibility**: DiffRhythm2 October 2025, Node.js 16+, Python 3.10