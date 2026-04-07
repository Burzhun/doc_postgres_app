export type CreatePoasDraftResponse = {
  poaNumber: string;
  creationDate: string;
  data: string;
  lastDraftUpdateDate: string;
  startDate: string;
  endDate: string;
  relationshipType: string;
  formatCoreVersion: string;
};

export type CreatePoasError = {
  title: string;
  errors: {
    [key: string]: string[];
  };
};
