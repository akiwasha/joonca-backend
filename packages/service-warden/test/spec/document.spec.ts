import {fetchInvoices} from '../../src/api/joonca';
import dayjs from 'dayjs';
import {generateDocumentNumber} from '../../src/utils/document';

jest.mock('../../src/api/joonca', () => ({
  fetchInvoices: jest.fn()
}));
jest.mock('dayjs');

describe('generateDocumentNumber', () => {
  it('should return the correct invoice number for the first invoice of the year', async () => {
    (fetchInvoices as jest.Mock).mockResolvedValue([]);
    (dayjs as unknown as jest.Mock).mockReturnValue({format: () => '2023'});

    const invoiceNumber = await generateDocumentNumber('worker1', 'invoice');

    expect(invoiceNumber).toBe('2023-00001');
  });

  it('should increment the invoice number suffix for subsequent invoices in the same year', async () => {
    (fetchInvoices as jest.Mock).mockResolvedValue([{number: '2023-00001'}]);
    (dayjs as unknown as jest.Mock).mockReturnValue({format: () => '2023'});

    const invoiceNumber = await generateDocumentNumber('worker1', 'invoice');

    expect(invoiceNumber).toBe('2023-00002');
  });

  it('should reset the invoice number suffix when the year changes', async () => {
    (fetchInvoices as jest.Mock).mockResolvedValue([{number: '2023-00050'}]);
    (dayjs as unknown as jest.Mock).mockReturnValue({format: () => '2024'});

    const invoiceNumber = await generateDocumentNumber('worker1', 'invoice');

    expect(invoiceNumber).toBe('2024-00001');
  });

  it('should also work if the previous invoice used the old api', async () => {
    (fetchInvoices as jest.Mock).mockResolvedValue([{number: '210715231395'}]);
    (dayjs as unknown as jest.Mock).mockReturnValue({format: () => '2024'});

    const invoiceNumber = await generateDocumentNumber('worker1', 'invoice');

    expect(invoiceNumber).toBe('2024-00001');
  });
});
