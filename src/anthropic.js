import { config } from './config.js';
import { postJson } from './http.js';

function extractText(response) {
  return (response?.content || [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('\n')
    .trim();
}

export async function askClaude({ system, prompt, maxTokens = 5000 }) {
  const response = await postJson(config.anthropic.endpoint, {
    headers: {
      'x-api-key': config.anthropic.apiKey,
      'anthropic-version': config.anthropic.version
    },
    body: {
      model: config.anthropic.model,
      max_tokens: maxTokens,
      temperature: 0.2,
      system,
      messages: [{ role: 'user', content: prompt }]
    }
  });

  return extractText(response);
}

export function parseJsonFromModel(text) {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/```json\s*([\s\S]*?)```/i) || trimmed.match(/(\{[\s\S]*\})/);
    if (!match) throw new Error('Claude response did not contain parseable JSON.');
    return JSON.parse(match[1]);
  }
}

export async function askClaudeJson({ system, prompt, maxTokens = 5000 }) {
  const response = await postJson(config.anthropic.endpoint, {
    headers: {
      'x-api-key': config.anthropic.apiKey,
      'anthropic-version': config.anthropic.version
    },
    body: {
      model: config.anthropic.model,
      max_tokens: maxTokens,
      temperature: 0.1,
      system,
      messages: [{ role: 'user', content: prompt }],
      tool_choice: { type: 'tool', name: 'emit_json' },
      tools: [
        {
          name: 'emit_json',
          description: 'Emit the final report data as a strict JSON object.',
          input_schema: {
            type: 'object',
            additionalProperties: true
          }
        }
      ]
    }
  });

  const toolUse = (response?.content || []).find((part) => part.type === 'tool_use' && part.name === 'emit_json');
  if (!toolUse) {
    throw new Error('Claude did not return the expected JSON tool response.');
  }

  return toolUse.input;
}
