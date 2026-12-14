import { domainForCategory, gamesInCategory, templateCount } from './categoryDomain';

describe('domainForCategory', () => {
  it('matches the four game groups by name, ignoring spaces and hamza spelling', () => {
    expect(domainForCategory('الحروف والكتابة')).toBe('letters');
    expect(domainForCategory('  القراءة   واللغة ')).toBe('reading');
    expect(domainForCategory('الرياضيات والحساب')).toBe('math');
    expect(domainForCategory('الإنتباه والذاكرة والتفكير')).toBe('thinking');
  });

  it('returns null for any other category', () => {
    expect(domainForCategory('الذاكرة والتسلسل')).toBeNull();
    expect(domainForCategory('')).toBeNull();
    expect(domainForCategory(null)).toBeNull();
  });

  it('counts the offered games of each group', () => {
    expect(templateCount('letters')).toBe(9);
    expect(templateCount('reading')).toBe(1);
    expect(templateCount('math')).toBe(10);
    expect(templateCount('thinking')).toBe(5);
  });
});

describe('gamesInCategory', () => {
  it('counts every ready game and does not count a game created from one of them twice', () => {
    expect(gamesInCategory('thinking', [])).toBe(5);
    expect(gamesInCategory('thinking', ['robot-path', 'robot-path-2'])).toBe(5);
    expect(gamesInCategory('thinking', ['memory-pairs'])).toBe(6);
  });

  it('counts only saved games in any other category', () => {
    expect(gamesInCategory(null, [])).toBe(0);
    expect(gamesInCategory(null, ['robot-path', 'memory-pairs'])).toBe(2);
  });
});
