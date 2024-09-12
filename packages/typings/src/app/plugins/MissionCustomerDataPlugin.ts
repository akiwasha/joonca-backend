export type MissionCustomerDataPluginProps = {
  hasMissionCustomerData?: boolean; //Whether the mission will contain additional data specific to a customer
  isCarrefourMission?: boolean;
  missionCustomerData?: //related to Carrefour missions
  {sessionNumber?: string; versionDate?: Date};
};
