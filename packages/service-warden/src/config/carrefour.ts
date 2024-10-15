export const GESTION_MM_DOCUMENTSFOLDER_DRIVEID = 'b!N_sHs989rUqXcBSIM1X9lGwViXIQ4-xDo7Q16Qb7k27O6vdPvuuQSq8yFxReFATK'; //driveId du dossier documents du groupe Gestion_MM: 'https://monmartinfr.sharepoint.com/sites/Gestion_MM/Documents%20partages'
export const REMOTE_CARREFOUR_FILE_PATH = 'Projet Carrefour/Suivi Carrefour v1.37.xlsm'; //location of the Carrefour Excel file stored on Microsoft Graph (Sharepoint group named Gestion_MM)
export const LOCAL_CARREFOUR_FILENAME = 'SuiviCarrefour.xlsm'; // Name of the file as saved in local
export const LOCAL_CARREFOUR_FILE_DOWNLOAD_FOLDER = 'packages/service-warden/src/fixtures/'; // location of the download folder in local
export const LOCAL_CARREFOUR_FILE_PATH = LOCAL_CARREFOUR_FILE_DOWNLOAD_FOLDER + LOCAL_CARREFOUR_FILENAME;
export const LOCAL_CARREFOUR_WORKERS_JSON_FILENAME = 'excelWorkers.json';
export const LOCAL_CARREFOUR_WORKERS_JSON_FILE_PATH =
  LOCAL_CARREFOUR_FILE_DOWNLOAD_FOLDER + LOCAL_CARREFOUR_WORKERS_JSON_FILENAME;

export const CARREFOUR_VALID_WORKPLACEROLES = ['Animateur Carrefour', 'Référent Carrefour'];
export const CARREFOUR_MISSION_SALARY_GRID_BY_ROLE = [
  {role: 'Animateur Carrefour', salary: 500},
  {role: 'Référent Carrefour', salary: 550}
];
export const CARREFOUR_MISSION_DEFAULT_HOURS_DURATION = 7; // 7 hours
export const CARREFOUR_MISSION_DEFAULT_SALARY = 500; // 7 hours
