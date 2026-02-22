import axios from 'axios';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import { config } from './config';

const OPENAI_API = 'https://api.openai.com/v1';
const FILE_PREFIX = 'lol-pipeline-';

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.openai.apiKey}`,
  };
  if (config.openai.projectId) {
    headers['OpenAI-Project'] = config.openai.projectId;
  }
  return headers;
}

async function listExistingFiles(): Promise<Array<{ id: string; filename: string }>> {
  try {
    const { data } = await axios.get(`${OPENAI_API}/files`, {
      headers: getHeaders(),
      params: { purpose: 'assistants' },
      timeout: 15000,
    });
    return (data.data || []).filter((f: any) => f.filename.startsWith(FILE_PREFIX));
  } catch (err: any) {
    console.warn('[Delivery] Failed to list files:', err.response?.data?.error?.message || err.message);
    return [];
  }
}

async function deleteFile(fileId: string, filename: string): Promise<void> {
  try {
    await axios.delete(`${OPENAI_API}/files/${fileId}`, {
      headers: getHeaders(),
      timeout: 10000,
    });
    console.log(`[Delivery] Deleted old file: ${filename} (${fileId})`);
  } catch (err: any) {
    console.warn(`[Delivery] Failed to delete ${filename}:`, err.response?.data?.error?.message || err.message);
  }
}

async function uploadFile(filePath: string, filename: string): Promise<string | null> {
  try {
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath), { filename });
    form.append('purpose', 'assistants');

    const { data } = await axios.post(`${OPENAI_API}/files`, form, {
      headers: {
        ...getHeaders(),
        ...form.getHeaders(),
      },
      timeout: 30000,
    });

    console.log(`[Delivery] Uploaded: ${filename} → ${data.id} (${data.bytes} bytes)`);
    return data.id;
  } catch (err: any) {
    console.error(`[Delivery] Upload failed for ${filename}:`, err.response?.data?.error?.message || err.message);
    return null;
  }
}

export async function deliverToOpenAI(version: string): Promise<boolean> {
  if (!config.openai.apiKey) {
    console.warn('[Delivery] Skipped — no OPENAI_API_KEY configured');
    return false;
  }

  console.log('[Delivery] Starting upload to OpenAI...');

  // Delete old pipeline files
  const existing = await listExistingFiles();
  for (const file of existing) {
    await deleteFile(file.id, file.filename);
  }

  // Upload new files
  const files = [
    { local: 'champion-trimmed.json', remote: `${FILE_PREFIX}champion-trimmed-${version}.json` },
    { local: 'item-trimmed.json', remote: `${FILE_PREFIX}item-trimmed-${version}.json` },
    { local: 'meta-context.txt', remote: `${FILE_PREFIX}meta-context-${version}.txt` },
  ];

  const uploadedIds: string[] = [];
  for (const { local, remote } of files) {
    const localPath = path.join(config.outputDir, local);
    if (!fs.existsSync(localPath)) {
      console.error(`[Delivery] File not found: ${localPath}`);
      continue;
    }
    const id = await uploadFile(localPath, remote);
    if (id) uploadedIds.push(id);
  }

  console.log(`[Delivery] Uploaded ${uploadedIds.length}/${files.length} files`);
  return uploadedIds.length === files.length;
}
