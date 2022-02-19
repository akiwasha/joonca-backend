import {getWSDL, createIvalisErpClient} from '../../src/api/ivalis-erp';
import {castJooncaInvoice} from '../../src/utils/casting';
import {documentFixture, IvalisEprDocument} from '../../src/api/ivalis-erp/typings';
import {writeFile} from 'fs/promises';
import {invoice} from '../fixtures/joonca/invoice';
// jest.mock('src/api/ivalis');

describe.skip('ivalis-erp', () => {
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
  describe.only('utils', () => {
    it('should properly cast a joonca invoice', async () => {
      const result = castJooncaInvoice(invoice);
      expect(result).toMatchSnapshot();
    });
  });

  describe('WSJOONCA CreateDocumentAsync', () => {
    it('should properly access "WSJOONCA" webservice', async () => {
      const client = await createIvalisErpClient('WSJOONCA');
      const document: IvalisEprDocument = {
        Type: '0',
        No: '201208107202',
        JooncaID: 'NEYVhT7WX',
        DocumentDate: '2020-12-08',
        JobNo: '10449', // idValis (id du projet idValis: ex. 928097 / a0K0800000fBP08EAG)
        PostingDescription: 'Mission réalisée le 2020-12-08',
        ReferenceID: 'id10449/1710616',
        PaymentTerms: 'CPT',
        IvalisResourceNo: 'J_0001234567', // idValis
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
              Type: '0', // 'Item'
              No: '0_0002', // '1_0001'
              Quantity: '2.9', // '1.8'
              Description: 'Heures de Travail', // 'Inventoriste: heures de travail réalisées',
              VATIdentifier: 'EXO', // 'EXO'
              UnitCost: '14' // 14
            }
          ]
        }
      };
      const params = {
        _XmlPort: {
          Document: {
            // @NOTE namespace override
            attributes: {
              xmlns: 'urn:microsoft-dynamics-nav/xmlports/x50001'
            },
            ...document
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
