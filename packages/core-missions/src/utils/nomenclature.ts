import {NOMENCLATURE_CATEGORIES, NOMENCLATURE_OPTIONS} from '../locale/fr/nomenclature';

type NomenclatureCode = keyof typeof NOMENCLATURE_OPTIONS;

export const getNomenclatureLabel = (code: NomenclatureCode) => {
  const label = `${code} ${getCategoryLabel(code)} - ${getOptionLabel(code)}`;
  return label;
};

const getCategoryLabel = (code: NomenclatureCode) => {
  return (
    NOMENCLATURE_CATEGORIES[code.charAt(0) as keyof typeof NOMENCLATURE_CATEGORIES] ??
    'Catégorie de nomenclature inconnue'
  );
};

const getOptionLabel = (code: NomenclatureCode) => {
  return NOMENCLATURE_OPTIONS[code] ?? 'Option de nomenclature inconnue';
};
