/**
 * Rooms in the inside view. box is [x0, x1, z0, z1] in metres; eye and look are where a visitor
 * arrives and faces. basis says how the room was modelled: 'photo', 'lab' or 'idea'.
 * points are the things named when Names is on, as [text, x, height, z].
 */
export const FLOOR = { y: 11.2, h: 3.35, x0: -11, x1: 29, front: 12.5, back: -12.5, hall: 1.4 };

export const BASIS = {
  photo: 'Modelled from photos',
  lab: 'Fittings from WUB lab photos',
  idea: 'Illustrative room',
  plan: 'Illustrative layout',
};

export const ROOMS = [
  { id: 'steps', name: 'Entrance', level: 0, basis: 'photo', box: [14, 28, 12.8, 30], eye: [21.9, 23.6], look: [20.2, 3.6, 12.8], text: 'Marble stairs climb between a red wall and a blue wall to the glass doors.', points: [['Glass doors', 19.3, 4.4, 12.9], ['Red wall', 17.2, 4.4, 15.5], ['Blue wall', 24.2, 4.6, 15.5]] },
  { id: 'hall', name: 'Entrance hall', level: 0, basis: 'idea', box: [15, 24, -9.7, 12.8], eye: [20.6, 11.2], look: [19.2, 2.9, -4], text: 'Behind the glass doors. The desk, seats and lifts are our own layout.', points: [['Reception', 16.8, 3.2, -0.2], ['Lifts', 23.8, 4.4, -1.2]] },
  { id: 'lobby', name: 'Glass lobby', level: 1, basis: 'photo', box: [12.5, 19.1, -9.8, -1.4], eye: [16.9, -5.6], look: [15.6, 12.55, -12], text: 'An upper lobby with a glass wall, a blue side wall and a planted balcony over open land.', points: [['Glass doors', 15.75, 2.75, -9.8], ['Lifts', 18.9, 2.6, -5.8]] },
  { id: 'balcony', name: 'Balcony', level: 1, basis: 'photo', box: [12.5, 19.1, -12.6, -9.8], eye: [17.9, -10.7], look: [13.2, 12.3, -15.5], text: 'Potted palms line the rail, with grassland and tin roofs below.', points: [] },
  { id: 'corridor', name: 'Corridor', level: 1, basis: 'idea', box: [-11, 29, -1.4, 1.4], eye: [20.5, 0.15], look: [0, 12.5, 0], text: 'Classrooms and labs open off both sides. The order of the rooms is our own.', points: [] },
  { id: 'class1', name: 'Classroom', level: 1, basis: 'idea', door: [-2.3, 1.4], box: [-11, -1, 1.4, 12.5], eye: [-1.7, 3.2], look: [-9.5, 12.25, 8.2], text: 'Red writing chairs face a whiteboard and projector, like the ones in WUB’s class photos.', points: [['Whiteboard', -10.9, 2.35, 4.7], ['Projector screen', -10.9, 2.75, 9.2], ['Writing chairs', -5, 1.2, 8]] },
  { id: 'class2', name: 'Seminar room', level: 1, basis: 'idea', door: [7.4, 1.4], box: [-1, 8.6, 1.4, 12.5], eye: [7.9, 3.1], look: [0.4, 12.2, 8.4], text: 'Shared tables for lectures and presentations.', points: [['Whiteboard', -0.9, 2.35, 4.7], ['Projector screen', -0.9, 2.75, 9.2]] },
  { id: 'computer', name: 'Computer lab', level: 1, basis: 'lab', door: [-9.9, -1.4], box: [-11, -1.6, -12.5, -1.4], eye: [-4.75, -11.75], look: [-6.6, 12.1, -2.5], text: 'Long rows of computers face the whiteboard, as in WUB’s own photo of the lab.', points: [['Whiteboard', -5.9, 2.4, -1.6], ['Computers', -6.2, 1.5, -7.5]] },
  { id: 'power', name: 'Electrical lab', level: 1, basis: 'lab', door: [4.2, -1.4], box: [-1.6, 5.4, -12.5, -1.4], eye: [-0.6, -2.3], look: [4.3, 12.2, -9.6], text: 'Machine test racks and black workbenches stand under blue curtains.', points: [['Test racks', 1.9, 2.05, -11.5], ['Workbench', 4.8, 1.8, -7.9]] },
  { id: 'science', name: 'Science lab', level: 1, basis: 'lab', door: [6.6, -1.4], box: [5.4, 12.5, -12.5, -1.4], eye: [9, -11.9], look: [9, 12.0, -2.5], text: 'Polished wooden benches carry glassware on one side and spring stands on the other.', points: [['Chemistry bench', 7.5, 1.5, -7.5], ['Physics bench', 10.6, 2.1, -6.8]] },
  { id: 'studio', name: 'Design studio', level: 1, basis: 'idea', door: [17.3, 1.4], box: [8.6, 18.6, 1.4, 12.5], eye: [18, 3], look: [10.5, 12.0, 8.6], text: 'Drawing tables and card models for architecture students.', points: [['Study models', 9.2, 1.6, 6], ['Drawing tables', 13.2, 1.5, 7]] },
  { id: 'library', name: 'Library', level: 1, basis: 'idea', door: [20.4, 1.4], box: [18.6, 29, 1.4, 12.5], eye: [19.9, 2.7], look: [26, 12.1, 9.4], text: 'Bookshelves and reading tables. WUB lists about 13,000 books.', points: [['Bookshelves', 24.4, 2.4, 4], ['Reading tables', 24.4, 1.2, 9.4]] },
  { id: 'canteen', name: 'Canteen', level: 1, basis: 'idea', door: [21.6, -1.4], box: [19.1, 29, -12.5, -1.4], eye: [20, -2.4], look: [26.4, 12.0, -9.4], text: 'Round tables by the back windows, with a serving counter.', points: [['Counter', 27.3, 1.8, -7.2]] },
  { id: 'plan', name: 'All rooms', level: 2, basis: 'plan', cam: [14, 50, 27], at: [9.4, 11, 1.5], text: 'The teaching floor with the roof lifted off. The order of the rooms is our own.', points: [] },
];

export const roomAt = (x, z, level) => ROOMS.find((r) => r.level === level && r.box && x >= r.box[0] && x <= r.box[1] && z >= r.box[2] && z <= r.box[3]);
