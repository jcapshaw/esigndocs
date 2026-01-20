import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

export const uploadPDF = async (file: File, path: string) => {
  console.log('uploadPDF called with file:', file.name, 'path:', path);
  try {
    const storageRef = ref(storage, path);
    console.log('Uploading to storage ref:', storageRef);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    console.log('Upload complete, download URL:', url);
    return url;
  } catch (error) {
    console.error('Error uploading PDF:', error);
    throw error;
  }
};