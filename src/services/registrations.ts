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
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Registration,
  RegistrationFormInput,
  RegistrationStatus,
  validateRegistrationInput,
} from '../types/registration';

const REGISTRATIONS_PATH = 'registrations';

function mapRegistrationDoc(snapshot: QueryDocumentSnapshot<DocumentData>): Registration {
  const data = snapshot.data();
  const status: RegistrationStatus =
    data.status === 'confirmed' || data.status === 'cancelled' ? data.status : 'new';

  return {
    id: snapshot.id,
    courseId: typeof data.courseId === 'string' ? data.courseId : '',
    courseTitle: typeof data.courseTitle === 'string' ? data.courseTitle : '',
    courseDate: typeof data.courseDate === 'string' ? data.courseDate : '',
    name: typeof data.name === 'string' ? data.name : '',
    email: typeof data.email === 'string' ? data.email : '',
    phone: typeof data.phone === 'string' ? data.phone : '',
    note: typeof data.note === 'string' ? data.note : '',
    consentAccepted: Boolean(data.consentAccepted),
    status,
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

function sortRegistrationsNewestFirst(list: Registration[]): Registration[] {
  return [...list].sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() ?? 0;
    const bTime = b.createdAt?.toMillis?.() ?? 0;
    if (bTime !== aTime) {
      return bTime - aTime;
    }
    return b.id.localeCompare(a.id);
  });
}

export async function submitCourseRegistration(
  input: RegistrationFormInput,
): Promise<string> {
  const validation = validateRegistrationInput(input);
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0];
    throw new Error(firstError || 'Ugyldige tilmeldingsoplysninger.');
  }

  try {
    const docRef = await addDoc(collection(db, REGISTRATIONS_PATH), {
      ...validation.sanitized,
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, REGISTRATIONS_PATH);
  }
}

export function subscribeAllRegistrationsAdmin(
  onData: (registrations: Registration[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(collection(db, REGISTRATIONS_PATH), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped = snapshot.docs.map(mapRegistrationDoc);
      onData(sortRegistrationsNewestFirst(mapped));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, REGISTRATIONS_PATH);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function updateRegistrationStatus(
  registrationId: string,
  status: RegistrationStatus,
): Promise<void> {
  const path = `${REGISTRATIONS_PATH}/${registrationId}`;
  try {
    await updateDoc(doc(db, REGISTRATIONS_PATH, registrationId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRegistration(registrationId: string): Promise<void> {
  const path = `${REGISTRATIONS_PATH}/${registrationId}`;
  try {
    await deleteDoc(doc(db, REGISTRATIONS_PATH, registrationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
