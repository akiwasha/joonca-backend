import type {Document, FileRef} from '../utils';

export type Position = Document & {
  name: string;
  category: string;
  profession: string;
  designation: string;
  description?: string;
  skills?: string[];
  isCustomPosition?: boolean;
  isDraft?: boolean;
  picture?: FileRef;
};
