ALTER TABLE dit205_rbac_db.news
  ADD COLUMN image_url VARCHAR(500) NULL;

UPDATE dit205_rbac_db.news
SET image_url = '/images/news/campus-semester.png'
WHERE title = 'Welcome to Semester 2/2026';

UPDATE dit205_rbac_db.news
SET image_url = '/images/news/exam-schedule.png'
WHERE title = 'Midterm Exam Schedule Released';

UPDATE dit205_rbac_db.news
SET image_url = '/images/news/faculty-open-house.png'
WHERE title = 'Faculty Open House';
