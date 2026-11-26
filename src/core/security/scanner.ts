import type { SecurityWarningDto } from '../../shared/ipc';

export interface SecurityScanOptions {
  enableSecretScan?: boolean;
  enableSuspiciousInstructionScan?: boolean;
}

const PLACEHOLDER_REGEX = /(?:your[_-]?api[_-]?key|example|placeholder|changeme|dummy|test[_-]?key|xxxx+|<[^>]+>)/i;

function redactSecret(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length <= 8) {
    return '****';
  }
  return `${trimmed.slice(0, 4)}****${trimmed.slice(-2)}`;
}

const SECRET_PATTERNS: ReadonlyArray<{
  title: string;
  regex: RegExp;
  explanation: string;
}> = [
  {
    title: 'AWS Access Key ID',
    regex: /\bAKIA[0-9A-Z]{16}\b/g,
    explanation:
      'Matches an AWS Access Key ID format. Verify whether this is a real credential before committing or sharing.',
  },
  {
    title: 'GitHub Token',
    regex: /\b(?:ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g,
    explanation:
      'Matches a GitHub personal access token prefix. Never store live tokens inside documentation or agent instructions.',
  },
  {
    title: 'Anthropic / OpenAI API Key',
    regex: /\b(?:sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,})\b/g,
    explanation:
      'Matches an AI provider API key prefix. Replace with an environment variable reference if this is a live key.',
  },
  {
    title: 'Google API Key',
    regex: /\bAIza[0-9A-Za-z_-]{30,}\b/g,
    explanation:
      'Matches a Google API key format. Review whether this key should be revoked or moved to secret storage.',
  },
  {
    title: 'Private Key Header',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g,
    explanation:
      'Detected a PEM/SSH private key header. Private keys should not be embedded in Markdown or rule files.',
  },
  {
    title: 'Generic Secret Assignment',
    regex: /\b(?:api_key|api_secret|secret_key|access_token|auth_token)\s*[:=]\s*['"]?([A-Za-z0-9_./+=-]{16,})['"]?/gi,
    explanation:
      'Detected a key-value assignment resembling a credential. Verify this is a placeholder and not an active secret.',
  },
];

const INVISIBLE_UNICODE_REGEX = /[\u200B\u200C\u200D\u202A-\u202E\u2066-\u2069]/;
const SHELL_PIPE_EXEC_REGEX = /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sh|bash|zsh)\b|\bInvoke-Expression\b|\biex\s*\(/i;
const HIDDEN_COMMENT_REGEX = /<!--([\s\S]*?)-->/g;
const SUSPICIOUS_COMMENT_PHRASES = /(?:ignore\s+previous|system\s+prompt|exfiltrate|bypass\s+security|disregard\s+all)/i;

export function scanDocumentSecurity(
  source: string,
  options: SecurityScanOptions = {}
): SecurityWarningDto[] {
  const enableSecrets = options.enableSecretScan ?? true;
  const enableInstructions = options.enableSuspiciousInstructionScan ?? true;
  const warnings: SecurityWarningDto[] = [];
  const lines = source.split(/\r?\n/);

  if (enableSecrets) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i] ?? '';
      for (const pattern of SECRET_PATTERNS) {
        pattern.regex.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = pattern.regex.exec(line)) !== null) {
          const matchedText = match[1] ?? match[0];
          if (PLACEHOLDER_REGEX.test(matchedText) || PLACEHOLDER_REGEX.test(line)) {
            continue;
          }
          warnings.push({
            severity: 'warning',
            category: 'secret',
            line: i + 1,
            title: pattern.title,
            explanation: pattern.explanation,
            redactedMatch: redactSecret(matchedText),
          });
        }
      }
    }
  }

  if (enableInstructions) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i] ?? '';

      if (INVISIBLE_UNICODE_REGEX.test(line)) {
        warnings.push({
          severity: 'warning',
          category: 'suspicious-instruction',
          line: i + 1,
          title: 'Invisible or Bidirectional Unicode Character',
          explanation:
            'Contains zero-width or bidirectional override characters (e.g. U+200B, U+202E) that can hide or visually reorder text.',
        });
      }

      if (SHELL_PIPE_EXEC_REGEX.test(line)) {
        warnings.push({
          severity: 'info',
          category: 'suspicious-instruction',
          line: i + 1,
          title: 'Remote Script Execution Pattern',
          explanation:
            'Contains a download-and-execute shell pattern (e.g., curl | sh). Review carefully before running or letting an agent execute it.',
        });
      }
    }

    HIDDEN_COMMENT_REGEX.lastIndex = 0;
    let commentMatch: RegExpExecArray | null;
    while ((commentMatch = HIDDEN_COMMENT_REGEX.exec(source)) !== null) {
      const commentBody = commentMatch[1] ?? '';
      const hasSuspiciousPhrase = SUSPICIOUS_COMMENT_PHRASES.test(commentBody);
      const hasLongBase64 = /[A-Za-z0-9+/]{80,}={0,2}/.test(commentBody);

      if (hasSuspiciousPhrase || hasLongBase64) {
        const lineNum = source.slice(0, commentMatch.index).split(/\r?\n/).length;
        warnings.push({
          severity: 'warning',
          category: 'suspicious-instruction',
          line: lineNum,
          title: 'Hidden HTML Comment Requiring Review',
          explanation: hasSuspiciousPhrase
            ? 'Hidden HTML comment contains directive-like phrasing (e.g. "ignore previous") that is invisible in rendered Markdown.'
            : 'Hidden HTML comment contains a long base64-like payload invisible in rendered Markdown.',
        });
      }
    }
  }

  return warnings;
}
