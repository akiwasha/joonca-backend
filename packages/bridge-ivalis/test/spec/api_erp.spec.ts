import {getWSDL, createIvalisErpClient} from '../../src/api/ivalis-erp';
import {documentFixture} from '../../src/api/ivalis-erp/typings';
import {writeFile} from 'fs/promises';
// jest.mock('src/api/ivalis');

describe('ivalis-erp', () => {
  it('should export functions', async () => {
    expect(typeof createIvalisErpClient).toEqual('function');
  });
  describe('clients', () => {
    it('should properly access "WSJOONCA" webservice', async () => {
      const client = await createIvalisErpClient('WSJOONCA');
      expect(client.describe()).toMatchSnapshot();
    });
    it('should properly access "WSJOONCAJOBS" webservice', async () => {
      const client = await createIvalisErpClient('WSJOONCAJOBS');
      expect(client.describe()).toMatchSnapshot();
    });
    it('should properly access "WSJOONCAVLE" webservice', async () => {
      const client = await createIvalisErpClient('WSJOONCAVLE');
      expect(client.describe()).toMatchSnapshot();
    });
  });
  describe('WSJOONCAJOBS ReadMultipleAsync', () => {
    it('should properly access "WSJOONCAJOBS" webservice', async () => {
      const client = await createIvalisErpClient('WSJOONCAJOBS');
      const results = await client.ReadMultipleAsync({setSize: 10});
      expect(results.length).toEqual(4);
      expect(results[0].ReadMultiple_Result.WSJOONCAJOBS.length).toEqual(10);
      expect(Object.keys(results[0].ReadMultiple_Result.WSJOONCAJOBS[0])).toEqual([
        'Key',
        'No',
        'Description',
        'Status',
        'Blocked',
        'Creation_Date',
        'Starting_Date',
        'Ending_Date',
        'Last_Date_Modified',
        'Global_Dimension_1_Code'
      ]);
    });
  });

  // urn:microsoft-dynamics-nav/xmlports/x50001
  // urn:microsoft-dynamics-nav/xmlports/x50001

  describe.only('WSJOONCA CreateDocumentAsync', () => {
    it('should properly access "WSJOONCA" webservice', async () => {
      const client = await createIvalisErpClient('WSJOONCA');
      const params = {
        _XmlPort: {
          Document: {
            // @NOTE namespace override
            attributes: {
              xmlns: 'urn:microsoft-dynamics-nav/xmlports/x50001'
            },
            Type: 'Invoice',
            No: '201208107200',
            JooncaID: 'NEYVhT7WG',
            DocumentDate: '2020-12-08',
            JobNo: '10449', // idValis (id du projet idValis: ex. 928097 / a0K0800000fBP08EAG)
            PostingDescription: 'string',
            ReferenceID: 'id907376/1710616',
            PaymentTerms: 'CPT',
            IvalisResourceNo: 'FNE0FR', // idValis
            Vendor: {
              Name: 'Surya Kudikala',
              Address: '41 Rue Auguste Blanqui',
              Address2: '',
              City: 'Choisy-le-Roi',
              PostCode: '94600',
              County: 'France',
              CountryRegionCode: 'FR',
              SirenNo: '84316781800023',
              VATRegistrationNo: ''
            },
            VendorBankAccount: {
              RIB: 'FR7610278061630002045830165'.substr(4),
              IBAN: 'FR7610278061630002045830165',
              SwiftCode: 'CMCIFR2A'
            },
            Lines: {
              Line: [
                {
                  Type: '1', // 'Item'
                  No: 'Item', // '1_0001'
                  Quantity: '1.8', // '1.8'
                  Description: 'TEST OLH', // 'Inventoriste: heures de travail réalisées',
                  VATIdentifier: '20', // 'EXO'
                  UnitCost: '120' // 14
                }
              ]
            }
          }
        }
      };
      d({params});
      await writeFile(`${__dirname}/../../tmp/request.xml`, '');
      const results = await client.CreateDocumentAsync(params);
      d({results});
      expect(results.length).toEqual(4);
      await writeFile(`${__dirname}/../../tmp/request.xml`, results[3].replace(/>/g, '>\n'));
    });
  });
});
