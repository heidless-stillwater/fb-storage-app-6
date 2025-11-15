
'use server';
/**
 * @fileOverview A server-side flow to proxy file downloads.
 * This flow fetches a file from a given URL on the server to bypass client-side CORS issues
 * and returns the file content as a Base64 string.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import fetch from 'node-fetch';

const DownloadProxyInputSchema = z.object({
  fileUrl: z.string().url().describe('The public URL of the file to download.'),
});

const DownloadProxyOutputSchema = z.object({
  data: z.string().describe('The file content as a Base64 encoded string.'),
  contentType: z.string().describe('The MIME type of the file.'),
});

export const downloadProxyFlow = ai.defineFlow(
  {
    name: 'downloadProxyFlow',
    inputSchema: DownloadProxyInputSchema,
    outputSchema: DownloadProxyOutputSchema,
  },
  async ({ fileUrl }) => {
    try {
      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }
      
      const contentType = response.headers.get('content-type') || 'application/octet-stream';
      const buffer = await response.arrayBuffer();
      const data = Buffer.from(buffer).toString('base64');
      
      return { data, contentType };

    } catch (error: any) {
      console.error('Download proxy flow failed:', error);
      throw new Error('Failed to download file through proxy.');
    }
  }
);
