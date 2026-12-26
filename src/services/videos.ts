import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentData,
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
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, VIDEOS_PATH);
  }
}

export async function deleteVideo(videoId: string): Promise<void> {
  const path = `${VIDEOS_PATH}/${videoId}`;
  try {
    await deleteDoc(doc(db, VIDEOS_PATH, videoId));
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
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, VIDEOS_PATH);
  }
}
