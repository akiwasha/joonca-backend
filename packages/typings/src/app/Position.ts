import type {Document, FileRef} from 'src/utils';

export type Position = Document & {
  name: string;
  category: string;
  profession: string;
  designation: string;
  description?: string;
  skills?: string[];
  isDraft?: boolean;
  picture?: FileRef;
};
