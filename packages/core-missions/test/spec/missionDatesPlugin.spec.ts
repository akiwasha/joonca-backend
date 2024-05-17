import {calculateDateSlotsDetails} from 'src/utils/dateSlots';

describe('missionDatesPlugin', () => {
  describe('calculateDateSlots', () => {
    it('should properly handle a single basic dateSlot', () => {
      const dateSlots = [
        {
          startDate: '2023-06-21T00:00:00.000Z',
          endDate: '2023-06-21T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T15:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(1);
      expect(info.minuteCount).toEqual(180);
      expect(info.hourCount).toEqual(3);
      expect(info.startsAt).toEqual(new Date('2023-06-21T12:00:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2023-06-21T15:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should handle multiple basic dateSlots', () => {
      const dateSlots = [
        {
          startDate: '2023-06-21T00:00:00.000Z',
          endDate: '2023-06-21T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T15:00:00.000Z'
        },
        {
          startDate: '2023-06-22T00:00:00.000Z',
          endDate: '2023-06-22T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T15:00:00.000Z'
        },
        {
          startDate: '2023-06-28T00:00:00.000Z',
          endDate: '2023-06-28T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T15:00:00.000Z'
        },
        {
          startDate: '2023-06-29T00:00:00.000Z',
          endDate: '2023-06-29T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T15:00:00.000Z'
        },
        {
          startDate: '2023-06-30T00:00:00.000Z',
          endDate: '2023-06-30T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T15:00:00.000Z'
        },
        {
          startDate: '2023-07-01T00:00:00.000Z',
          endDate: '2023-07-01T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T15:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(6);
      expect(info.minuteCount).toEqual(1080);
      expect(info.hourCount).toEqual(18);
      expect(info.startsAt).toEqual(new Date('2023-06-21T12:00:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2023-07-01T15:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should handle another set of multiple basic dateSlots', () => {
      const dateSlots = [
        {
          startDate: '2023-09-17T00:00:00.000Z',
          endDate: '2023-09-17T00:00:00.000Z',
          startTime: '1970-01-01T03:00:00.000Z',
          endTime: '1970-01-01T05:00:00.000Z'
        },
        {
          startDate: '2023-09-17T00:00:00.000Z',
          endDate: '2023-09-17T00:00:00.000Z',
          startTime: '1970-01-01T07:00:00.000Z',
          endTime: '1970-01-01T09:00:00.000Z'
        },
        {
          startDate: '2023-09-17T00:00:00.000Z',
          endDate: '2023-09-17T00:00:00.000Z',
          startTime: '1970-01-01T11:00:00.000Z',
          endTime: '1970-01-01T13:00:00.000Z'
        },
        {
          startDate: '2023-09-18T00:00:00.000Z',
          endDate: '2023-09-18T00:00:00.000Z',
          startTime: '1970-01-01T03:00:00.000Z',
          endTime: '1970-01-01T05:00:00.000Z'
        },
        {
          startDate: '2023-09-18T00:00:00.000Z',
          endDate: '2023-09-18T00:00:00.000Z',
          startTime: '1970-01-01T07:00:00.000Z',
          endTime: '1970-01-01T09:00:00.000Z'
        },
        {
          startDate: '2023-09-18T00:00:00.000Z',
          endDate: '2023-09-18T00:00:00.000Z',
          startTime: '1970-01-01T11:00:00.000Z',
          endTime: '1970-01-01T13:00:00.000Z'
        },
        {
          startDate: '2023-09-19T00:00:00.000Z',
          endDate: '2023-09-19T00:00:00.000Z',
          startTime: '1970-01-01T03:00:00.000Z',
          endTime: '1970-01-01T05:00:00.000Z'
        },
        {
          startDate: '2023-09-19T00:00:00.000Z',
          endDate: '2023-09-19T00:00:00.000Z',
          startTime: '1970-01-01T07:00:00.000Z',
          endTime: '1970-01-01T09:00:00.000Z'
        },
        {
          startDate: '2023-09-19T00:00:00.000Z',
          endDate: '2023-09-19T00:00:00.000Z',
          startTime: '1970-01-01T11:00:00.000Z',
          endTime: '1970-01-01T13:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(3);
      expect(info.minuteCount).toEqual(1080);
      expect(info.hourCount).toEqual(18);
      expect(info.startsAt).toEqual(new Date('2023-09-17T03:00:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2023-09-19T13:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should handle a single nextDay dateSlot (night mission for example)', () => {
      const dateSlots = [
        {
          startDate: '2023-06-21T00:00:00.000Z',
          endDate: '2023-06-22T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(2);
      expect(info.minuteCount).toEqual(240);
      expect(info.hourCount).toEqual(4);
      expect(info.startsAt).toEqual(new Date('2023-06-21T22:00:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2023-06-22T02:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should handle multiple nextDay dateSlots', () => {
      const dateSlots = [
        {
          startDate: '2023-06-21T00:00:00.000Z',
          endDate: '2023-06-22T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-22T00:00:00.000Z',
          endDate: '2023-06-23T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-28T00:00:00.000Z',
          endDate: '2023-06-29T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(5);
      expect(info.minuteCount).toEqual(720);
      expect(info.hourCount).toEqual(12);
      expect(info.startsAt).toEqual(new Date('2023-06-21T22:00:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2023-06-29T02:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should handle multiple nextDay dateSlots that are not chronologically ordered', () => {
      const dateSlots = [
        {
          startDate: '2023-06-21T00:00:00.000Z',
          endDate: '2023-06-22T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-22T00:00:00.000Z',
          endDate: '2023-06-23T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-29T00:00:00.000Z',
          endDate: '2023-06-30T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-07-01T00:00:00.000Z',
          endDate: '2023-07-02T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-28T00:00:00.000Z',
          endDate: '2023-06-29T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(8);
      expect(info.minuteCount).toEqual(1200);
      expect(info.hourCount).toEqual(20);
      expect(info.startsAt).toEqual(new Date('2023-06-21T22:00:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2023-07-02T02:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should handle a mix of basic and nextDay dateSlots', () => {
      const dateSlots = [
        {
          startDate: '2023-06-21T00:00:00.000Z',
          endDate: '2023-06-21T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T16:00:00.000Z'
        },
        {
          startDate: '2023-06-22T00:00:00.000Z',
          endDate: '2023-06-22T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T16:00:00.000Z'
        },
        {
          startDate: '2023-06-28T00:00:00.000Z',
          endDate: '2023-06-28T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T16:00:00.000Z'
        },
        {
          startDate: '2023-06-29T00:00:00.000Z',
          endDate: '2023-06-30T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-30T00:00:00.000Z',
          endDate: '2023-07-01T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-07-01T00:00:00.000Z',
          endDate: '2023-07-02T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(7);
      expect(info.minuteCount).toEqual(1440);
      expect(info.hourCount).toEqual(24);
      expect(info.startsAt).toEqual(new Date('2023-06-21T12:00:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2023-07-02T02:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should handle another mix of basic and nextDay dateSlots', () => {
      const dateSlots = [
        {
          startDate: '2023-06-21T00:00:00.000Z',
          endDate: '2023-06-22T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-22T00:00:00.000Z',
          endDate: '2023-06-23T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-28T00:00:00.000Z',
          endDate: '2023-06-29T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        },
        {
          startDate: '2023-06-29T00:00:00.000Z',
          endDate: '2023-06-29T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T16:00:00.000Z'
        },
        {
          startDate: '2023-06-30T00:00:00.000Z',
          endDate: '2023-06-30T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T16:00:00.000Z'
        },
        {
          startDate: '2023-07-01T00:00:00.000Z',
          endDate: '2023-07-01T00:00:00.000Z',
          startTime: '1970-01-01T12:00:00.000Z',
          endTime: '1970-01-01T16:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(7);
      expect(info.minuteCount).toEqual(1440);
      expect(info.hourCount).toEqual(24);
      expect(info.startsAt).toEqual(new Date('2023-06-21T22:00:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2023-07-01T16:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should properly handle a complex dateSlot', () => {
      const dateSlots = [
        {
          startDate: '2024-06-21T00:00:00.000Z',
          endDate: '2024-06-21T00:00:00.000Z',
          startTime: '1970-01-01T10:30:00.000Z',
          endTime: '1970-01-01T12:30:00.000Z'
        },
        {
          startDate: '2024-06-26T00:00:00.000Z',
          endDate: '2024-06-30T00:00:00.000Z',
          startTime: '1970-01-01T05:30:00.000Z',
          endTime: '1970-01-01T10:30:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(6);
      expect(info.hourCount).toEqual(103);
      expect(info.minuteCount).toEqual(6180);
      expect(info.startsAt).toEqual(new Date('2024-06-21T10:30:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2024-06-30T10:30:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
    it('should properly handle complex dateSlots with nextDay', () => {
      const dateSlots = [
        {
          startDate: '2024-06-21T00:00:00.000Z',
          endDate: '2024-06-21T00:00:00.000Z',
          startTime: '1970-01-01T10:30:00.000Z',
          endTime: '1970-01-01T12:30:00.000Z'
        },
        {
          startDate: '2024-06-26T00:00:00.000Z',
          endDate: '2024-06-30T00:00:00.000Z',
          startTime: '1970-01-01T22:00:00.000Z',
          endTime: '1970-01-01T02:00:00.000Z'
        }
      ];
      const info = calculateDateSlotsDetails(dateSlots);
      expect(info.dayCount).toEqual(6);
      expect(info.hourCount).toEqual(78);
      expect(info.minuteCount).toEqual(4680);
      expect(info.startsAt).toEqual(new Date('2024-06-21T10:30:00.000Z'));
      expect(info.endsAt).toEqual(new Date('2024-06-30T02:00:00.000Z'));
      // expect(info).toMatchSnapshot();
    });
  });
});
