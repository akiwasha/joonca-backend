import {reduceDateSlotsDetails} from 'src/models/plugins/missionDatesPlugin';

describe('missionDatesPlugin', () => {
  describe('reduceDateSlots', () => {
    it('should properly handle a basic single dateSlot', () => {
      const dateSlots = [
        {
          startDate: '2018-11-08T00:00:00.000Z',
          endDate: '2018-11-14T00:00:00.000Z',
          weekDays: [1, 2, 3, 4, 5, 6, 0],
          startTime: '1970-01-01T10:00:00.000Z',
          endTime: '1970-01-01T18:00:00.000Z'
        }
      ];
      const info = reduceDateSlotsDetails(dateSlots);
      expect(info).toMatchSnapshot();
    });
    it('should properly handle a nextDay single dateSlot', () => {
      const dateSlots = [
        {
          startDate: '2018-11-08T00:00:00.000Z',
          endDate: '2018-11-08T00:00:00.000Z',
          weekDays: [1, 2, 3, 4, 5, 6, 0],
          startTime: '1970-01-01T18:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        }
      ];
      const info = reduceDateSlotsDetails(dateSlots);
      expect(info).toMatchSnapshot();
    });
  });
});
