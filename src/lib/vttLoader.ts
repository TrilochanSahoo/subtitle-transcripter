import fs from 'fs'
import path from 'path'
import { Document } from "@langchain/core/documents";

export interface VTTLoaderOptions{
    chunkSize?: number;
    chunkCharLimit?: number;
}

export interface Cue {
  start: string;
  end: string;
  text: string;
}


export class VTTLoader {
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async load(): Promise<Document[]> {
    const vtt = fs.readFileSync(this.filePath, "utf-8");
    const lines = vtt.split(/\r?\n/).map((l) => l.trim());

    const rawCues: { text: string; timestamp: string }[] = [];

    const docs: Document[] = [];
    let currentTimestamp = "";
    let buffer: string[] = [];

    for (const line of lines) {
      if (!line || line === "WEBVTT") continue;

      // skip cue index numbers (e.g., "372")
      if (/^\d+$/.test(line)) continue;

      // timestamp line
      if (line.includes("-->")) {
        // flush previous block
        if (buffer.length > 0 && currentTimestamp) {
          rawCues.push({
            text: buffer.join(" "),
            timestamp: currentTimestamp,
          });
        }
        buffer = [];
        currentTimestamp = line;
      } else {
        // subtitle text
        buffer.push(line);
      }
    }

    // flush last block
    if (buffer.length > 0 && currentTimestamp) {
      rawCues.push({
        text: buffer.join(" "),
        timestamp: currentTimestamp,
      });
    }

    let chunkText: string[] = [];
    let chunkStart = "";
    let chunkEnd = "";

    for (const cue of rawCues) {
      if (!chunkStart) chunkStart = cue.timestamp.split("-->")[0].trim();
      chunkEnd = cue.timestamp.split("-->")[1].trim();
      chunkText.push(cue.text);

      // combine until length > ~200 chars or ~5 cues
      if (chunkText.join(" ").length > 1000 || chunkText.length >= 20) {
        docs.push(
          new Document({
            pageContent: chunkText.join(" "),
            metadata: {
                source: this.filePath,
              timestamp: `${chunkStart} --> ${chunkEnd}`,
            },
          })
        );
        chunkText = [];
        chunkStart = "";
        chunkEnd = "";
      }
    }


    if (chunkText.length > 0) {
      docs.push(
        new Document({
          pageContent: chunkText.join(" "),
          metadata: {
            source: this.filePath,
            timestamp: `${chunkStart} --> ${chunkEnd}`,
          },
        })
      );
    }

    return docs;
  }
}