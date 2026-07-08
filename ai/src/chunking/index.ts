/**
 * A simple recursive text chunker that splits text by paragraphs, then sentences, then words
 * to fit within a maximum chunk size while preserving context.
 */

export interface ChunkOptions {
  maxTokens?: number; // Approximate max characters or tokens
  overlap?: number;
}

export function chunkText(text: string, options: ChunkOptions = {}): string[] {
  // Rough approximation: 1 token ~= 4 characters. We'll chunk by characters for simplicity.
  // Default: ~500 tokens = ~2000 characters
  const maxChars = (options.maxTokens || 500) * 4;
  const overlapChars = (options.overlap || 50) * 4;

  const chunks: string[] = [];
  
  // Clean up text
  const cleanText = text.replace(/\s+/g, ' ').trim();
  
  if (cleanText.length <= maxChars) {
    return [cleanText];
  }

  // Split by double newline (paragraphs)
  const paragraphs = text.split(/\n\s*\n/);
  
  let currentChunk = '';

  for (const paragraph of paragraphs) {
    const p = paragraph.trim();
    if (!p) continue;

    if (currentChunk.length + p.length > maxChars) {
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        // Start new chunk with overlap
        const overlapStart = Math.max(0, currentChunk.length - overlapChars);
        currentChunk = currentChunk.substring(overlapStart) + '\n\n' + p;
      } else {
        // If a single paragraph is too long, we need to split it by sentences
        const sentences = p.match(/[^.!?]+[.!?]+/g) || [p];
        for (const sentence of sentences) {
          if (currentChunk.length + sentence.length > maxChars) {
            chunks.push(currentChunk.trim());
            const overlapStart = Math.max(0, currentChunk.length - overlapChars);
            currentChunk = currentChunk.substring(overlapStart) + ' ' + sentence;
          } else {
            currentChunk += (currentChunk ? ' ' : '') + sentence;
          }
        }
      }
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + p;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}
