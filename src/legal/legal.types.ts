export type WredcDataPowerOfAttorney = {
  file: string;
  size: number;
  powerOfAttorney?: WredcDataPowerOfAttorney;
};

type WredcDataSignatureBase = {
  date: string;
  snils: string;
};

export type WredcDataSesSignature = WredcDataSignatureBase & {
  simple: true;
};

export type WredcDataQesSignature = WredcDataSignatureBase & {
  x509: {
    file: string;
    size: number;
  };
  powerOfAttorney?: WredcDataPowerOfAttorney;
};

export type WredcDataSignature = WredcDataSesSignature | WredcDataQesSignature;

export type WredcDataAttachment = {
  '@extention': string;
  file: string;
  size: number;
  annotation?: string;
  employersign?: WredcDataSignature[];
  employeesign?: WredcDataSignature[];
};

export type WredcDataEmployeeInfo = {
  lastnameinfo: string;
  firstnameinfo: string;
  patronymicInfo?: string;
  jobtitle?: string;
  signature?: WredcDataSignature[];
};

export type WredcDataDocInfo = {
  docName: string;
  docNumber?: string;
  date: string;
  docType: string;
  annotation?: string;
  file: string;
  size: number;
  signature?: WredcDataSignature[];
  attachment?: WredcDataAttachment;
  employeeinfo?: WredcDataEmployeeInfo[];
};

export type WredcDataContent = {
  employername: string;
  innemployer: string;
  ogrn: string;
  kpp?: string;
  jobtitle?: string;
  docinfo: WredcDataDocInfo;
};

export type WredcData = {
  '@xmlns:xsi': 'http://www.w3.org/2001/XMLSchema-instance';
  '@xmlns:xsd': 'http://www.w3.org/2001/XMLSchema';
  '@xmlns:edoc': 'https://mintrud.gov.ru/uploads/editor/0e/45/xml_schema_v.1.1.xsd';
  '@created': string;
  '@id': string;
  '@version': '1.1';
  content: WredcDataContent;
};
