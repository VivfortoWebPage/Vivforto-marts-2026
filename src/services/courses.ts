import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  QueryDocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Course,
  CourseFormInput,
  DEFAULT_SEED_COURSES,
  validateCourseInput,
} from '../types/course';

const COURSES_PATH = 'courses';

function mapCourseDoc(snapshot: QueryDocumentSnapshot<DocumentData>): Course {
  const data = snapshot.data();
  const highlights = Array.isArray(data.highlights)
    ? data.highlights
        .filter(
          (item): item is { title: string; text: string } =>
            item && typeof item.title === 'string' && typeof item.text === 'string',
        )
        .map((item) => ({ title: item.title, text: item.text }))
    : [];

  return {
    id: snapshot.id,
    level: typeof data.level === 'string' ? data.level : '',
    title: typeof data.title === 'string' ? data.title : '',
    dateTime: typeof data.dateTime === 'string' ? data.dateTime : '',
    price: typeof data.price === 'string' ? data.price : '',
    location: typeof data.location === 'string' ? data.location : '',
    address: typeof data.address === 'string' ? data.address : '',
    description: typeof data.description === 'string' ? data.description : '',
    highlights,
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    isPublished: Boolean(data.isPublished),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

function sortCourses(courses: Course[]): Course[] {
  return [...courses].sort((a, b) => {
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

export function subscribePublishedCourses(
  onData: (courses: Course[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, COURSES_PATH),
    where('isPublished', '==', true),
    limit(50),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs.map(mapCourseDoc);
      onData(sortCourses(mapped));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COURSES_PATH);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeAllCoursesAdmin(
  onData: (courses: Course[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(collection(db, COURSES_PATH), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs.map(mapCourseDoc);
      onData(sortCourses(mapped));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COURSES_PATH);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createCourse(
  input: CourseFormInput,
  adminUid: string,
): Promise<string> {
  const validation = validateCourseInput(input);
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0];
    throw new Error(firstError || 'Ugyldige kursusdata.');
  }

  try {
    const docRef = await addDoc(collection(db, COURSES_PATH), {
      ...validation.sanitized,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COURSES_PATH);
  }
}

export async function updateCourse(
  courseId: string,
  input: CourseFormInput,
): Promise<void> {
  const validation = validateCourseInput(input);
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0];
    throw new Error(firstError || 'Ugyldige kursusdata.');
  }

  const path = `${COURSES_PATH}/${courseId}`;
  try {
    await updateDoc(doc(db, COURSES_PATH, courseId), {
      ...validation.sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCoursePublished(
  courseId: string,
  nextIsPublished: boolean,
): Promise<void> {
  const path = `${COURSES_PATH}/${courseId}`;
  try {
    await updateDoc(doc(db, COURSES_PATH, courseId), {
      isPublished: nextIsPublished,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderCourses(
  orderedCourses: Course[],
  indexA: number,
  indexB: number,
): Promise<void> {
  if (
    indexA < 0 ||
    indexB < 0 ||
    indexA >= orderedCourses.length ||
    indexB >= orderedCourses.length
  ) {
    return;
  }

  const nextList = [...orderedCourses];
  const temp = nextList[indexA];
  nextList[indexA] = nextList[indexB];
  nextList[indexB] = temp;

  try {
    const batch = writeBatch(db);
    nextList.forEach((course, idx) => {
      if (course.sortOrder !== idx) {
        batch.update(doc(db, COURSES_PATH, course.id), {
          sortOrder: idx,
          updatedAt: serverTimestamp(),
        });
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, COURSES_PATH);
  }
}

export async function deleteCourse(courseId: string): Promise<void> {
  const path = `${COURSES_PATH}/${courseId}`;
  try {
    await deleteDoc(doc(db, COURSES_PATH, courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importDefaultCourses(adminUid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    DEFAULT_SEED_COURSES.forEach((course, idx) => {
      const ref = doc(collection(db, COURSES_PATH));
      batch.set(ref, {
        ...course,
        sortOrder: idx,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COURSES_PATH);
  }
}
