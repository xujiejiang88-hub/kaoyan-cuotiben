import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ImageRecord, Question } from '../types';

interface NotebookDB extends DBSchema {
  questions: { key: string; value: Question };
  images: { key: string; value: ImageRecord };
}

const DB_NAME = 'kaoyan-cuotiben';
const DB_VERSION = 1;

let database: Promise<IDBPDatabase<NotebookDB>> | null = null;

function db(): Promise<IDBPDatabase<NotebookDB>> {
  if (!database) {
    database = openDB<NotebookDB>(DB_NAME, DB_VERSION, {
      upgrade(next) {
        if (!next.objectStoreNames.contains('questions')) next.createObjectStore('questions', { keyPath: 'id' });
        if (!next.objectStoreNames.contains('images')) next.createObjectStore('images', { keyPath: 'id' });
      },
    });
  }
  return database;
}

export async function listQuestions(): Promise<Question[]> {
  return (await db()).getAll('questions');
}

export async function putQuestion(question: Question): Promise<void> {
  await (await db()).put('questions', question);
}

export async function removeQuestion(id: string): Promise<void> {
  await (await db()).delete('questions', id);
}

export async function getImage(id: string): Promise<ImageRecord | undefined> {
  return (await db()).get('images', id);
}

export async function putImage(image: ImageRecord): Promise<void> {
  await (await db()).put('images', image);
}

export async function removeImage(id: string): Promise<void> {
  await (await db()).delete('images', id);
}

export async function clearDatabase(): Promise<void> {
  const connection = await db();
  const tx = connection.transaction(['questions', 'images'], 'readwrite');
  await tx.objectStore('questions').clear();
  await tx.objectStore('images').clear();
  await tx.done;
}
