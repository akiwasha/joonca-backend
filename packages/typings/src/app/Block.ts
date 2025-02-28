import type {Document, ForeignRef} from '../utils';
import {Organization} from './Organization';
import {User} from './User';

export type BlockType =
  | 'TOTAL' // Blocage complet
  | 'PARTIAL'; // Blocage partiel

export type BlockScope =
  | 'ORGANIZATION' // Blocage au niveau organisation
  | 'USER'; // Blocage au niveau utilisateur

export type FeatureType =
  | 'CREATE_MISSIONS' // Créer une nouvelle mission
  | 'CREATE_MANUAL_INVOICES'; // Créer une facture dans l'éditeur de factures

export type Block = Document & {
  user?: ForeignRef<User>; // Seulement si l'utilisateur est bloqué individuellement
  organization?: ForeignRef<Organization>; //Seulement si toute l'organization est bloquée
  scope: BlockScope;
  type: BlockType;
  reason?: string; // Raison optionnelle du blocage
  expiresAt?: Date; // Date d'expiration optionnelle
  blockedFeatures?: FeatureType[]; // Liste des fonctionnalités bloquées si blocage partiel
};
