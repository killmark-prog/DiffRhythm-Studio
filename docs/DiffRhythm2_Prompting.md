# DiffRhythm2: Prompt Engineering & Best Practices

**Purpose**: Maximize music generation quality through effective prompt crafting  
**Based on**: Academic paper evaluations + community findings  
**For**: Node.js developers interfacing with DiffRhythm2

---

## 1. PROMPT ANATOMY

### Core Components of Effective Prompts

```
[Genre] + [Mood/Emotion] + [Instrumentation] + [Production Quality]
```

**Example Breakdown**:
```
"Synthwave electronic music with dreamy, nostalgic vibes,
rich synthesizer pads and vintage arcade drums,
lo-fi aesthetic with warm analog compression"

├─ Genre: "Synthwave electronic"
├─ Mood: "dreamy, nostalgic"
├─ Instrumentation: "synthesizer pads, vintage arcade drums"
└─ Production: "lo-fi aesthetic"
```

**Recommended Length**: 50-200 characters
- Too short (<30 chars): Model struggles to extract style
- Optimal (50-150 chars): Best balance
- Too long (>300 chars): May overfit to specific words

---

## 2. GENRE CATEGORIES & KEYWORDS

### Rock & Alternative
```
✓ "Hard rock, aggressive, heavy distortion"
✓ "Indie rock, jangly guitar, alternative vibe"
✓ "Progressive rock, complex arrangements"
✗ Bad: "Rock" (too vague)
```

### Pop & Commercial
```
✓ "Pop, upbeat, catchy hooks, radio-friendly"
✓ "Synth-pop, 80s nostalgia, bright synthesizers"
✗ Bad: "Pop, popular style"
```

### Electronic & Experimental
```
✓ "Techno, hypnotic beat, industrial percussion"
✓ "Ambient electronic, ethereal pads, minimalist"
✓ "IDM (Intelligent Dance Music), complex rhythms"
```

### Hip-Hop & Rap
```
✓ "Boom-bap hip-hop, soulful samples, vintage"
✓ "Trap, aggressive hi-hats, heavy 808 bass"
✓ "Lo-fi hip-hop, chill vibes, analog samples"
```

### Jazz & Blues
```
✓ "Jazz ballad, piano-led, intimate vocals"
✓ "Fusion jazz, funky bass, complex chords"
✓ "Smooth jazz, relaxed groove, sophisticated"
```

### Classical & Orchestral
```
✓ "Classical orchestral, dramatic strings, cinematic"
✓ "Contemporary classical, atonal, experimental"
✓ "String quartet, intimate chamber ensemble"
```

### Folk & Acoustic
```
✓ "Celtic folk, traditional instruments, storytelling"
✓ "Indie folk, acoustic guitar, emotional intimacy"
✓ "Country folk, harmonica, Americana roots"
```

---

## 3. MOOD & EMOTION KEYWORDS

### Primary Mood Dimensions

```javascript
const moodKeywords = {
  happy: ["upbeat", "energetic", "joyful", "optimistic", "bright"],
  sad: ["melancholic", "somber", "mournful", "bittersweet", "wistful"],
  intense: ["aggressive", "dark", "ominous", "powerful", "dramatic"],
  calm: ["peaceful", "serene", "ambient", "relaxing", "tranquil"],
  excited: ["ecstatic", "euphoric", "energetic", "thrilling"],
  mysterious: ["enigmatic", "ethereal", "surreal", "otherworldly"],
  romantic: ["romantic", "passionate", "intimate", "tender"],
  nostalgic: ["nostalgic", "retro", "vintage", "wistful", "memory-laden"]
};
```

---

## 4. INSTRUMENTATION SPECIFICATION

### Effective Instrument Descriptions

#### **Vocals**
```
✓ "clean vocals", "breathy vocals", "powerful vocals"
✓ "layered harmonies", "vocal harmonies"
✗ "singing" (too generic)
```

#### **Strings**
```
✓ "violin", "cello", "string section", "orchestral strings"
✓ "acoustic guitar", "electric guitar with reverb"
✓ "bass guitar", "upright bass"
```

#### **Keyboards & Synths**
```
✓ "synthesizer pads", "vintage Moog synth", "electric piano"
✓ "Rhodes piano", "synthesizer arpeggios"
✗ "synth" (ambiguous)
```

#### **Percussion & Drums**
```
✓ "live drums", "electronic drums", "acoustic drums"
✓ "808 bass drum", "hi-hat", "snare"
✓ "boom-bap beat", "trap hi-hats"
```

---

## 5. READY-TO-USE PROMPT EXAMPLES

### Rock Prompts
```
"Hard rock anthem with heavy distorted guitars, 
powerful drums, and aggressive vocals, energetic throughout"

"Indie rock track with jangly guitar, ethereal vocals, 
dreamy atmosphere, melancholic yet hopeful"

"Post-rock with building dynamics, string arrangements,
quiet verses leading to explosive choruses"
```

### Electronic Prompts
```
"Ambient electronic with ethereal synthesizer pads,
minimal beat, meditative and dreamy atmosphere"

"Synthwave with nostalgic 80s vibes, warm synth pads,
retro drums, cyberpunk atmosphere"

"Glitch hop with chopped vocal samples, complex drums,
avant-garde production, experimental arrangement"
```

### Hip-Hop Prompts
```
"Boom-bap hip-hop with soulful vinyl samples,
vintage drums, organic production, storytelling vibe"

"Trap track with aggressive 808s, rapid hi-hats,
dark minor key, trap snares, heavy bass"

"Lo-fi hip-hop, chill vibes, analog warmth,
jazz-influenced samples, relaxed groove, study beats"
```

### Ambient & Atmospheric
```
"Ambient meditation music with flowing synthesizers,
nature sounds, peaceful and tranquil atmosphere"

"Dark ambient with eerie drones, mysterious atmosphere,
unsettling yet beautiful, minimalist arrangement"

"Cinematic ambient with orchestral elements,
dramatic builds, emotional depth, film-scoring style"
```

---

## 6. WHAT NOT TO DO

### ❌ Anti-Patterns to Avoid

**Too Vague**:
```
"Music"
"Rock"
"Good song"
"Popular style"
```

**Contradictory**:
```
"Happy and depressing at the same time"
"Loud and intimate"
"Chaotic and organized"
```

**Overspecified** (Too Technical):
```
"A-major chord progression with specific voicings,
12/8 time signature, exactly 138 BPM"
```

**Narrative Instead of Descriptive**:
```
"A song about my feelings when I was sad"
"The song I heard on the radio yesterday"
```

---

## 7. TROUBLESHOOTING POOR GENERATIONS

### Issue: Style Not Matching
**Problem**: Generated music doesn't match your prompt

**Solutions**:
- Make prompt more specific
- Add instruments: Instead of "Rock", use "Rock with electric guitar"
- Add mood: Instead of "Electronic", use "Electronic with dark ambient vibes"
- Increase `cfg_strength` (4.0 → 5.0)

### Issue: Lyric Alignment Poor
**Problem**: Lyrics don't align well with music

**Solutions**:
- Ensure lyrics have clear structure with `[verse]`/`[chorus]`
- Increase `num_inference_steps` (128 → 256)
- Keep lyrics clear and singable

### Issue: Audio Quality Low
**Problem**: Generated audio sounds distorted or poor quality

**Solutions**:
- ⚠️ Check scheduler: Use "midpoint" NOT "euler"
- Increase `num_inference_steps` (64 → 128)
- Verify your GPU has sufficient VRAM (12GB+)

### Issue: Style Inconsistent
**Problem**: Style varies throughout the song

**Solutions**:
- Use more specific and consistent descriptors
- Avoid contradictory mood words
- DiffRhythm2 applies global style (can't change mid-song)

---

## 8. PROMPT OPTIMIZATION WORKFLOW

### Step 1: Start Basic
```
"Rock with guitar and drums"
```

### Step 2: Add Mood
```
"Rock with guitar and drums, melancholic atmosphere"
```

### Step 3: Add Specifics
```
"Melancholic rock with electric guitar, drums,
slow tempo, introspective energy"
```

### Step 4: Add Production Details
```
"Melancholic rock with electric guitar and drums,
slow tempo, introspective energy, warm analog production,
vintage reverb on vocals"
```

### A/B Testing Strategy
1. Generate with Prompt A (seed: 1)
2. Generate with Prompt B (seed: 1)
3. Compare results
4. Refine better prompt
5. Repeat until satisfied

---

## 9. TESTED EFFECTIVE PROMPTS

### Universal Best Performers
```
"Jazz ballad, piano and saxophone, slow tempo, 
romantic mood, warm analog production, intimate vocals"

"Indie rock with reverb guitar, melancholic vocals,
building dynamics, emotional depth, bedroom producer aesthetic"

"Ambient electronic with ethereal pads, minimalist beat,
dreamy atmosphere, healing vibes, meditative quality"
```

### Best for Lyric Alignment
```
"Pop with clear structure, verse-chorus-verse,
upbeat drums, simple melody, easy to sing"

"Rap track with consistent beat, clear rhythm,
boom-bap style, steady percussion, rhythmic delivery"
```

### Best for Audio Quality
```
"Classical orchestral, professional string arrangement,
cinematic scope, dramatic dynamics, sophisticated harmony"

"Jazz fusion, live instrumentation, complex chords,
professional studio production, sophisticated arrangement"
```

---

## 10. QUICK REFERENCE TABLE

| Aspect | Good | Bad |
|--------|------|-----|
| **Genre** | "Indie rock" | "Rock" |
| **Mood** | "melancholic, hopeful" | "sad" |
| **Instruments** | "electric guitar, drums" | "guitar and drums" |
| **Production** | "warm analog, vintage reverb" | "good quality" |
| **Length** | 50-150 chars | <30 or >300 chars |
| **Structure** | Multiple elements | Single word |

---

**Document Version**: 1.0  
**Last Updated**: 2025-12-20  
**Audience**: Node.js developers, Music producers, DiffRhythm2 users