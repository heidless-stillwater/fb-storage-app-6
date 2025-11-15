
'use server';

import { transformImage as transformImageFlow, TransformImageInput } from '@/ai/flows/image-transformation-flow';
import { downloadProxyFlow } from '@/ai/flows/download-proxy-flow';


export async function transformImage(input: TransformImageInput): Promise<string> {
    return await transformImageFlow(input);
}

export async function downloadFileAction(fileUrl: string): Promise<{ data: string; contentType: string }> {
    return await downloadProxyFlow({ fileUrl });
}
