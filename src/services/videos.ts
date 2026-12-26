import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentData,
  getDocs,
  limit,
  onSnapshot,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_SEED_VIDEOS,
  validateVideoInput,
  VIDEO_LIMITS,
  VideoFormInput,
  VideoItem,
} from '../types/video';

const VIDEOS_PATH = 'videos';
const PUBLISHED_VIDEOS_CACHE_KEY = 'vivforto_published_videos_v1';

interface CachedVideoRecord {
  id: string;
  youtubeId: string;
  title: string;
  description: string;
  sortOrder: number;
}

let memoryPublishedVideos: VideoItem[] | null = null;
let inFlightPublishedFetch: Promise<VideoItem[]> | null = null;

function mapVideoDoc(snapshot: QueryDocumentSnapshot<DocumentData>): VideoItem {
  const data = snapshot.data();
  const rawYoutubeId = typeof data.youtubeId === 'string' ? data.youtubeId : '';

  return {
    id: snapshot.id,
    youtubeId: VIDEO_LIMITS.youtubeIdPattern.test(rawYoutubeId) ? rawYoutubeId : '',
    title: typeof data.title === 'string' ? data.title : '',
    description: typeof data.description === 'string' ? data.description : '',
    isPublished: Boolean(data.isPublished),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

function sortVideos(videos: VideoItem[]): VideoItem[] {
  return [...videos].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) {
      return a.sortOrder - b.sortOrder;
    }
    const aTime = a.createdAt?.toMillis?.() ?? 0;
    const bTime = b.createdAt?.toMillis?.() ?? 0;
    if (aTime !== bTime) {
      return aTime - bTime;
    }
    return a.id.localeCompare(b.id);
  });
}

function writePublishedVideosCache(videos: VideoItem[]): void {
  memoryPublishedVideos = videos;
  if (typeof window === 'undefined') return;
  try {
    const compact: CachedVideoRecord[] = videos.map((v) => ({
      id: v.id,
      youtubeId: v.youtubeId,
      title: v.title,
      description: v.description,
      sortOrder: v.sortOrder,
    }));
    window.localStorage.setItem(PUBLISHED_VIDEOS_CACHE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function invalidatePublishedVideosCache(): void {
  memoryPublishedVideos = null;
  inFlightPublishedFetch = null;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PUBLISHED_VIDEOS_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getCachedPublishedVideos(): VideoItem[] | null {
  if (memoryPublishedVideos !== null) {
    return memoryPublishedVideos;
  }
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(PUBLISHED_VIDEOS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;

    const hydrated: VideoItem[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item.id === 'string' &&
        typeof item.youtubeId === 'string' &&
        VIDEO_LIMITS.youtubeIdPattern.test(item.youtubeId) &&
        typeof item.title === 'string' &&
        typeof item.description === 'string' &&
        typeof item.sortOrder === 'number'
      ) {
        hydrated.push({
          id: item.id,
          youtubeId: item.youtubeId,
          title: item.title,
          description: item.description,
          isPublished: true,
          sortOrder: item.sortOrder,
          createdBy: '',
          createdAt: null,
          updatedAt: null,
        });
      }
    }

    memoryPublishedVideos = sortVideos(hydrated);
    return memoryPublishedVideos;
  } catch {
    return null;
  }
}

/**
 * Fetches published videos once via getDocs with in-flight deduplication and
 * updates the in-memory + localStorage cache for instant subsequent renders.
 */
export async function fetchPublishedVideos(forceRefresh = false): Promise<VideoItem[]> {
  if (!forceRefresh && memoryPublishedVideos !== null) {
    return memoryPublishedVideos;
  }

  if (inFlightPublishedFetch) {
    return inFlightPublishedFetch;
  }

  const q = query(
    collection(db, VIDEOS_PATH),
    where('isPublished', '==', true),
    limit(50),
  );

  inFlightPublishedFetch = getDocs(q)
    .then((snapshot) => {
      const mapped = snapshot.docs.map(mapVideoDoc).filter((v) => Boolean(v.youtubeId));
      const sorted = sortVideos(mapped);
      writePublishedVideosCache(sorted);
      return sorted;
    })
    .catch((error) => {
      handleFirestoreError(error, OperationType.LIST, VIDEOS_PATH);
    })
    .finally(() => {
      inFlightPublishedFetch = null;
    });

  return inFlightPublishedFetch;
}

/**
 * Silently warms the published videos cache before the user opens the Videoer view.
 */
export function prefetchPublishedVideos(): void {
  if (memoryPublishedVideos !== null || inFlightPublishedFetch !== null) {
    return;
  }
  void fetchPublishedVideos(true).catch(() => {
    // Ignore background prefetch errors; active view handles error UI
  });
}

export function subscribePublishedVideos(
  onData: (videos: VideoItem[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, VIDEOS_PATH),
    where('isPublished', '==', true),
    limit(50),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs.map(mapVideoDoc).filter((v) => Boolean(v.youtubeId));
      const sorted = sortVideos(mapped);
      writePublishedVideosCache(sorted);
      onData(sorted);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, VIDEOS_PATH);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeAllVideosAdmin(
  onData: (videos: VideoItem[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(collection(db, VIDEOS_PATH), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs.map(mapVideoDoc);
      onData(sortVideos(mapped));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, VIDEOS_PATH);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createVideo(
  input: VideoFormInput,
  adminUid: string,
): Promise<string> {
  const validation = validateVideoInput(input);
  if (!validation.valid || !validation.sanitized) {
    const firstError = Object.values(validation.errors)[0];
    throw new Error(firstError || 'Ugyldige videooplysninger.');
  }

  try {
    const docRef = await addDoc(collection(db, VIDEOS_PATH), {
      ...validation.sanitized,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    invalidatePublishedVideosCache();
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, VIDEOS_PATH);
  }
}

export async function updateVideo(
  videoId: string,
  input: VideoFormInput,
): Promise<void> {
  const validation = validateVideoInput(input);
  if (!validation.valid || !validation.sanitized) {
    const firstError = Object.values(validation.errors)[0];
    throw new Error(firstError || 'Ugyldige videooplysninger.');
  }

  const path = `${VIDEOS_PATH}/${videoId}`;
  try {
    await updateDoc(doc(db, VIDEOS_PATH, videoId), {
      ...validation.sanitized,
      updatedAt: serverTimestamp(),
    });
    invalidatePublishedVideosCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleVideoPublished(
  videoId: string,
  nextIsPublished: boolean,
): Promise<void> {
  const path = `${VIDEOS_PATH}/${videoId}`;
  try {
    await updateDoc(doc(db, VIDEOS_PATH, videoId), {
      isPublished: nextIsPublished,
      updatedAt: serverTimestamp(),
    });
    invalidatePublishedVideosCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderVideos(
  orderedVideos: VideoItem[],
  indexA: number,
  indexB: number,
): Promise<void> {
  if (
    indexA < 0 ||
    indexB < 0 ||
    indexA >= orderedVideos.length ||
    indexB >= orderedVideos.length
  ) {
    return;
  }

  const nextList = [...orderedVideos];
  const temp = nextList[indexA];
  nextList[indexA] = nextList[indexB];
  nextList[indexB] = temp;

  try {
    const batch = writeBatch(db);
    nextList.forEach((video, idx) => {
      if (video.sortOrder !== idx) {
        batch.update(doc(db, VIDEOS_PATH, video.id), {
          sortOrder: idx,
          updatedAt: serverTimestamp(),
        });
      }
    });
    await batch.commit();
    invalidatePublishedVideosCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, VIDEOS_PATH);
  }
}

export async function deleteVideo(videoId: string): Promise<void> {
  const path = `${VIDEOS_PATH}/${videoId}`;
  try {
    await deleteDoc(doc(db, VIDEOS_PATH, videoId));
    invalidatePublishedVideosCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importDefaultVideos(adminUid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    DEFAULT_SEED_VIDEOS.forEach((video, idx) => {
      const ref = doc(collection(db, VIDEOS_PATH));
      batch.set(ref, {
        ...video,
        sortOrder: idx,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    invalidatePublishedVideosCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, VIDEOS_PATH);
  }
}
