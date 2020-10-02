import type {Document} from 'src/typings/utils';

export type Position = Document & {
  name: string;
  description: string;
  category: string;
  designation: string;
  skills: string[];
  isDraft: boolean;
  picture: string;
};
