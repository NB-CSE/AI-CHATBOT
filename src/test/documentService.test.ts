import { describe, expect, it } from 'vitest';
import {
  extractKeyInformationLocally,
  generateStudyNotesLocally,
  isSupportedDocument,
  parseUploadedFile,
  summarizeDocumentLocally,
} from '../services/documentService';

describe('documentService', () => {
  it('validates supported document formats', () => {
    expect(isSupportedDocument('chapter1.pdf')).toBe(true);
    expect(isSupportedDocument('resume.docx')).toBe(true);
    expect(isSupportedDocument('data.csv')).toBe(true);
    expect(isSupportedDocument('app.tsx')).toBe(true);
    expect(isSupportedDocument('video.mp4')).toBe(false);
  });

  it('parses text and JSON files and generates summaries and study notes', async () => {
    const sampleJson = new File(
      [JSON.stringify({ project: 'AuraMind', version: 2, features: ['chat', 'docs', 'code'] })],
      'config.json',
      { type: 'application/json' },
    );

    const parsedJson = await parseUploadedFile(sampleJson);
    expect(parsedJson.ext).toBe('json');
    expect(parsedJson.textContent).toContain('"project": "AuraMind"');
    expect(extractKeyInformationLocally(parsedJson)).toContain('Top-level keys');

    const article = new File(
      [
        'Artificial intelligence improves student learning through interactive tutoring. ' +
          'Spaced repetition helps learners retain core ideas over weeks. ' +
          'Practice quizzes reveal knowledge gaps early before final exams. ' +
          'Clear summaries turn dense chapters into actionable study checklists.',
      ],
      'study.txt',
      { type: 'text/plain' },
    );
    const parsedTxt = await parseUploadedFile(article);
    expect(summarizeDocumentLocally(parsedTxt, 2)).toContain('•');
    expect(generateStudyNotesLocally(parsedTxt, 'beginner')).toContain('Study Notes: study.txt');
  });
});
