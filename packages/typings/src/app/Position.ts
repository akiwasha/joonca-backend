import type {Document, FileRef} from 'src/utils';

export type Position = Document & {
  name: string;
  description?: string;
  category?: string;
  designation?: string;
  skills?: string[];
  isDraft?: boolean;
  picture?: FileRef;
};
