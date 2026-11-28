/**
 * Intelligent Real-Time Prompt Analyzer
 * Evaluates any user prompt and accurately identifies whether it is:
 * - Zero-Shot (0 demonstration exemplar pairs)
 * - One-Shot (exactly 1 demonstration exemplar pair before the test task)
 * - Few-Shot (2 or more demonstration exemplar pairs)
 */

export function analyzePrompt(text = '', systemText = '') {
  const combined = `${systemText ? systemText + '\n' : ''}${text}`.trim();
  const lower = combined.toLowerCase();

  if (!text || text.trim().length === 0) {
    return {
      paradigm: 'Zero-Shot',
      badgeColor: 'stone',
      description: 'Awaiting prompt input. Type or paste your prompt to analyze its paradigm in real time.',
      demonstrationCount: 0,
      evidenceList: ['No prompt text provided yet.'],
      techniques: [],
      anatomy: [
        { name: 'Persona / System', active: Boolean(systemText.trim()), detail: systemText.trim() ? 'System persona framed' : 'None' },
        { name: 'Context Delimiters', active: false, detail: 'None' },
        { name: 'Demonstrations', active: false, detail: '0 Demonstrations (Zero-Shot)' },
        { name: 'Target Task / Format', active: false, detail: 'None' },
      ],
      anatomyScore: systemText.trim() ? 1 : 0,
      metrics: { wordCount: 0, charCount: 0, approxTokens: 0 },
    };
  }

  // -------------------------------------------------------------
  // 1. ADVANCED DEMONSTRATION & SHOT CLASSIFIER
  // -------------------------------------------------------------
  const evidence = [];
  let detectedExamples = 0;

  // A. Detect explicit numbered examples (e.g. "Example 1:", "Example 2:", "Ex 1:", "Sample 1:")
  const numberedExMatches = combined.match(/(?:example|sample|demo|demonstration|case|instance)\s*#?\s*\d+[:\-\.]/gi) || [];
  if (numberedExMatches.length > 0) {
    detectedExamples = Math.max(detectedExamples, numberedExMatches.length);
    evidence.push(`Found ${numberedExMatches.length} explicit numbered example markers (${numberedExMatches.slice(0, 3).map(m => m.trim()).join(', ')}${numberedExMatches.length > 3 ? '...' : ''}).`);
  }

  // B. Detect Input/Output or Question/Answer or User/Assistant pairs
  // Look for pairs where the output is actually populated (demonstration) vs empty trailing output (target test)
  const ioPattern = /(?:^|\n)[ \t]*(?:input|user|q|question|prompt|text|phrase|query)\s*(?:\d+)?[ \t]*[:\-\)]([^\n]*)([\s\S]*?)(?:^|\n)[ \t]*(?:output|assistant|a|answer|response|label|sentiment|category|result|translation)\s*(?:\d+)?[ \t]*[:\-\)]([^\n]*)/gi;
  
  let ioMatches = 0;
  let match;
  while ((match = ioPattern.exec(combined)) !== null) {
    const inputVal = (match[1] || '').trim();
    const outputVal = (match[3] || '').trim();

    // If the output has meaningful content (not just empty or a single delimiter), it's a demonstration!
    if (outputVal.length > 0 && !/^[\s\-–—:;,\.]*$/.test(outputVal)) {
      ioMatches++;
    }
  }

  if (ioMatches > 0) {
    if (ioMatches > detectedExamples) {
      detectedExamples = ioMatches;
    }
    evidence.push(`Found ${ioMatches} completed input/output demonstration pair${ioMatches > 1 ? 's' : ''}.`);
  }

  // C. Detect arrow mapping patterns e.g. "cat -> animal" or "'bad' => 'negative'"
  const arrowLines = combined.split('\n').filter((line) => {
    const trimmed = line.trim();
    // Exclude markdown arrows in prose
    if (/^[#>\-\*]/.test(trimmed) && !trimmed.includes('->') && !trimmed.includes('=>')) return false;
    // Line must have Left -> Right where both sides have non-empty words
    const arrowMatch = trimmed.match(/^([^->=➔→]{2,40})\s*(?:->|=>|➔|→|::)\s*(.+)$/);
    if (arrowMatch) {
      const left = arrowMatch[1].trim();
      const right = arrowMatch[2].trim();
      return left.length > 0 && right.length > 0 && !/^[\s\-–—:;,\.]*$/.test(right);
    }
    return false;
  });

  if (arrowLines.length > 0) {
    if (arrowLines.length > detectedExamples) {
      detectedExamples = arrowLines.length;
    }
    evidence.push(`Found ${arrowLines.length} inline mapped demonstration rule${arrowLines.length > 1 ? 's' : ''} (e.g. "A ➔ B").`);
  }

  // D. Unnumbered single "Example:" or "Demonstration:" without numbers
  if (detectedExamples === 0) {
    const singleExMatch = combined.match(/(?:^|\n)[ \t]*(?:###?[ \t]*)?(?:example|demonstration|sample|demo|for example)\s*[:\-\n]/i);
    if (singleExMatch) {
      detectedExamples = 1;
      evidence.push('Found single demonstration block ("Example:" / "Demonstration:").');
    }
  }

  // E. Final Classification
  let paradigm = 'Zero-Shot';
  let badgeColor = 'stone';
  let description = '';

  if (detectedExamples >= 2) {
    paradigm = 'Few-Shot';
    badgeColor = 'sage';
    description = `Classified as Few-Shot (${detectedExamples} demonstration pairs). The prompt guides the model by in-context learning through multiple reference patterns.`;
  } else if (detectedExamples === 1) {
    paradigm = 'One-Shot';
    badgeColor = 'ochre';
    description = 'Classified as One-Shot (1 demonstration pair). A single exemplar provides a concrete baseline for output formatting and style.';
  } else {
    paradigm = 'Zero-Shot';
    badgeColor = 'stone';
    description = 'Classified as Zero-Shot (0 demonstration pairs). The prompt relies purely on direct instruction, persona framing, and pre-trained model knowledge.';
    if (evidence.length === 0) {
      evidence.push('Direct instruction format with no prior exemplar demonstrations.');
    }
  }

  // -------------------------------------------------------------
  // 2. DETECT SECONDARY TECHNIQUES
  // -------------------------------------------------------------
  const techniques = [];

  // Chain-of-Thought
  const cotPatterns = [
    /think\s+step\s+by\s+step/i,
    /step-by-step/i,
    /reasoning\s+(?:process|steps|first)/i,
    /break\s+down\s+(?:this|the|your)/i,
    /explain\s+your\s+(?:logic|thinking)/i,
    /first\s*,?\s*analyze/i,
    /let'?s\s+think/i,
    /reflect\s+before/i,
  ];
  if (cotPatterns.some((rgx) => rgx.test(combined))) {
    techniques.push({ id: 'cot', label: 'Chain-of-Thought', color: 'terracotta' });
  }

  // Role-Framed / Persona
  const rolePatterns = [
    /you\s+are\s+(?:an?|the)/i,
    /act\s+as\s+(?:an?|the)/i,
    /in\s+the\s+role\s+of/i,
    /as\s+an?\s+(?:expert|specialist|editor|consultant)/i,
  ];
  const hasPersona = rolePatterns.some((rgx) => rgx.test(combined)) || Boolean(systemText && systemText.trim().length > 5);
  if (hasPersona) {
    techniques.push({ id: 'role', label: 'Role-Framed', color: 'stone' });
  }

  // Structured Output / JSON / XML
  const structurePatterns = [
    /json/i,
    /xml/i,
    /```json/i,
    /schemas?/i,
    /key-value/i,
    /strictly\s+valid/i,
    /<[a-z0-9_-]+>.*<\/[a-z0-9_-]+>/i,
  ];
  if (structurePatterns.some((rgx) => rgx.test(combined))) {
    techniques.push({ id: 'structured', label: 'Structured JSON/XML', color: 'sage' });
  }

  // -------------------------------------------------------------
  // 3. STRUCTURAL ANATOMY
  // -------------------------------------------------------------
  const delimiterPattern = /(?:###|"""|---|```|<[a-z0-9_-]+>)/;
  const hasDelimiters = delimiterPattern.test(combined);

  const constraintPattern = /(?:format|constraint|limit|within\s+\d+|strictly|only\s+output|bullet\s+points|table|schema|no\s+preamble|keep\s+under)/i;
  const hasConstraints = constraintPattern.test(combined);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;
  const approxTokens = Math.ceil(charCount / 4) + (systemText ? Math.ceil(systemText.length / 4) : 0);

  const anatomy = [
    {
      name: 'Persona / System',
      active: Boolean(hasPersona),
      detail: hasPersona ? 'Role framing identified' : 'Direct instruction (no persona)',
    },
    {
      name: 'Context Delimiters',
      active: hasDelimiters,
      detail: hasDelimiters ? 'Structured delimiters (###, """, etc.)' : 'Freeform plain text',
    },
    {
      name: 'Demonstrations',
      active: detectedExamples > 0,
      detail: detectedExamples === 0 ? '0 Examples (Zero-Shot)' : `${detectedExamples} Exemplar Pair${detectedExamples > 1 ? 's' : ''}`,
    },
    {
      name: 'Format Constraint',
      active: hasConstraints,
      detail: hasConstraints ? 'Output boundaries specified' : 'Open-ended generation',
    },
  ];

  const anatomyScore = anatomy.filter((a) => a.active).length;

  return {
    paradigm,
    badgeColor,
    description,
    demonstrationCount: detectedExamples,
    evidenceList: evidence,
    techniques,
    anatomy,
    anatomyScore,
    metrics: {
      wordCount,
      charCount,
      approxTokens,
    },
  };
}
