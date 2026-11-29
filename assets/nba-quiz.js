// NBA Quiz (/nba-quiz/): daily 10-question multiple-choice NBA trivia + play by category.
// Question rules: stable historical facts only (no "current roster" or still-changing totals), checked against
// Basketball-Reference / NBA.com. Format: [category, difficulty E|M|H, question, [correct, wrong, wrong, wrong], why].
// The correct answer is always written first here; options are shuffled when shown.
const QUIZ_BANK = [
  // ---- MVPs & awards ----
  ['awards', 'E', 'Who won the 2023-24 NBA MVP award?', ['Nikola Jokic', 'Joel Embiid', 'Shai Gilgeous-Alexander', 'Giannis Antetokounmpo'], 'Jokic won his third MVP in 2024, after 2021 and 2022.'],
  ['awards', 'E', 'Who won the 2024-25 NBA MVP award?', ['Shai Gilgeous-Alexander', 'Nikola Jokic', 'Giannis Antetokounmpo', 'Jayson Tatum'], 'Gilgeous-Alexander won MVP and then led Oklahoma City to the 2025 title.'],
  ['awards', 'E', 'Who won the 2022-23 NBA MVP award?', ['Joel Embiid', 'Nikola Jokic', 'Giannis Antetokounmpo', 'Luka Doncic'], 'Embiid won the 2023 MVP after finishing second to Jokic the two previous years.'],
  ['awards', 'E', 'How many regular-season MVP awards did LeBron James win?', ['4', '3', '5', '6'], 'LeBron won MVP in 2009, 2010, 2012 and 2013.'],
  ['awards', 'E', 'Who was the 2023-24 NBA Rookie of the Year?', ['Victor Wembanyama', 'Chet Holmgren', 'Brandon Miller', 'Jaime Jaquez Jr.'], 'Wembanyama won the award unanimously with the Spurs.'],
  ['awards', 'M', 'Who is the only player to win MVP by a unanimous vote?', ['Stephen Curry', 'LeBron James', 'Michael Jordan', 'Shaquille O\'Neal'], 'Curry received all 131 first-place votes for the 2015-16 MVP.'],
  ['awards', 'M', 'In which season did Kobe Bryant win his only MVP award?', ['2007-08', '2005-06', '2008-09', '2001-02'], 'Bryant won the 2008 MVP, then the title and Finals MVP in 2009 and 2010.'],
  ['awards', 'M', 'Who became the youngest MVP in NBA history?', ['Derrick Rose', 'LeBron James', 'Kevin Durant', 'Magic Johnson'], 'Rose won the 2010-11 MVP at 22 years old.'],
  ['awards', 'M', 'Who was the 2024-25 NBA Rookie of the Year?', ['Stephon Castle', 'Zaccharie Risacher', 'Zach Edey', 'Jaylen Wells'], 'Castle, the No. 4 pick, won the award with the Spurs.'],
  ['awards', 'M', 'Who won Defensive Player of the Year for 2024-25?', ['Evan Mobley', 'Victor Wembanyama', 'Rudy Gobert', 'Dyson Daniels'], 'Mobley won the award with the Cavaliers.'],
  ['awards', 'M', 'Which of these players won Defensive Player of the Year four times?', ['Rudy Gobert', 'Draymond Green', 'Kawhi Leonard', 'Hakeem Olajuwon'], 'Gobert won his fourth in 2024, joining Dikembe Mutombo and Ben Wallace.'],
  ['awards', 'M', 'Who was the first player to win Finals MVP on the losing team?', ['Jerry West', 'Elgin Baylor', 'Wilt Chamberlain', 'Bill Russell'], 'West won the first Finals MVP in 1969, when the Lakers lost Game 7 to Boston. It has never happened again.'],
  ['awards', 'M', 'Who won Finals MVP in 2015, when the Warriors won their first title of the Curry era?', ['Andre Iguodala', 'Stephen Curry', 'Klay Thompson', 'Draymond Green'], 'Iguodala, who came off the bench in the regular season, won it for his defense on LeBron James.'],
  ['awards', 'H', 'In which season did Michael Jordan win both MVP and Defensive Player of the Year?', ['1987-88', '1990-91', '1991-92', '1995-96'], 'Jordan won both awards in 1987-88.'],
  ['awards', 'H', 'Who was the first player born outside the United States to win the NBA MVP award?', ['Hakeem Olajuwon', 'Dirk Nowitzki', 'Steve Nash', 'Patrick Ewing'], 'Olajuwon, born in Lagos, Nigeria, won MVP in 1993-94.'],
  ['awards', 'H', 'Which player won Sixth Man of the Year three times?', ['Lou Williams', 'Manu Ginobili', 'Jason Terry', 'Andre Iguodala'], 'Williams won it in 2015, 2018 and 2019. Jamal Crawford also won it three times.'],
  ['awards', 'H', 'Which team won the first NBA In-Season Tournament, in 2023?', ['Los Angeles Lakers', 'Indiana Pacers', 'Milwaukee Bucks', 'Boston Celtics'], 'The Lakers beat the Pacers in the final in Las Vegas.'],
  ['awards', 'H', 'Which team won the 2024 NBA Cup?', ['Milwaukee Bucks', 'Oklahoma City Thunder', 'Atlanta Hawks', 'Houston Rockets'], 'The Bucks beat the Thunder in the final.'],
  // ---- champions & Finals ----
  ['finals', 'E', 'Which team won the 2025 NBA championship?', ['Oklahoma City Thunder', 'Indiana Pacers', 'Boston Celtics', 'Denver Nuggets'], 'The Thunder beat the Pacers in seven games.'],
  ['finals', 'E', 'Which team won the 2024 NBA championship?', ['Boston Celtics', 'Dallas Mavericks', 'Denver Nuggets', 'Minnesota Timberwolves'], 'The Celtics beat the Mavericks in five games.'],
  ['finals', 'E', 'Which team won the 2023 NBA championship?', ['Denver Nuggets', 'Miami Heat', 'Golden State Warriors', 'Boston Celtics'], 'It was the Nuggets\' first title, won against Miami.'],
  ['finals', 'E', 'Who won Finals MVP in 2024?', ['Jaylen Brown', 'Jayson Tatum', 'Luka Doncic', 'Jrue Holiday'], 'Brown won it as Boston beat Dallas.'],
  ['finals', 'E', 'Who won Finals MVP in 2021?', ['Giannis Antetokounmpo', 'Khris Middleton', 'Devin Booker', 'Chris Paul'], 'Giannis scored 50 points in the clinching Game 6 against Phoenix.'],
  ['finals', 'E', 'Which player won Finals MVP with both the Spurs and the Raptors?', ['Kawhi Leonard', 'Tim Duncan', 'Kyle Lowry', 'Tony Parker'], 'Leonard won it with San Antonio in 2014 and Toronto in 2019.'],
  ['finals', 'E', 'Who won the most Finals MVP awards?', ['Michael Jordan', 'LeBron James', 'Magic Johnson', 'Tim Duncan'], 'Jordan won Finals MVP all six times the Bulls won the title.'],
  ['finals', 'E', 'Which team won the 2019 NBA title, the first for a franchise outside the United States?', ['Toronto Raptors', 'Vancouver Grizzlies', 'Milwaukee Bucks', 'Golden State Warriors'], 'The Raptors beat the Warriors in six games.'],
  ['finals', 'M', 'Which team came back from a 3-1 deficit to win the 2016 Finals?', ['Cleveland Cavaliers', 'Golden State Warriors', 'Miami Heat', 'San Antonio Spurs'], 'The Cavaliers were the first team to come back from 3-1 down in the Finals.'],
  ['finals', 'M', 'How many championships did Bill Russell win as a player?', ['11', '9', '8', '13'], 'Russell won 11 titles in 13 seasons with the Celtics.'],
  ['finals', 'M', 'How many NBA titles have the San Antonio Spurs won?', ['5', '4', '3', '6'], 'They won in 1999, 2003, 2005, 2007 and 2014.'],
  ['finals', 'M', 'The Milwaukee Bucks\' 2021 title was their first in how many years?', ['50', '35', '42', '27'], 'Their only other title came in 1971, with Kareem Abdul-Jabbar and Oscar Robertson.'],
  ['finals', 'M', 'Which team did Dirk Nowitzki\'s Mavericks beat to win the 2011 title?', ['Miami Heat', 'Los Angeles Lakers', 'Oklahoma City Thunder', 'Boston Celtics'], 'Dallas beat the Heat of LeBron James, Dwyane Wade and Chris Bosh in six games.'],
  ['finals', 'M', 'In which years did the "Bad Boys" Pistons win back-to-back titles?', ['1989 and 1990', '1987 and 1988', '1990 and 1991', '1988 and 1989'], 'Detroit won in 1989 and 1990. Their third title came in 2004.'],
  ['finals', 'M', 'Which team won the 2004 title, upsetting the Shaq and Kobe Lakers?', ['Detroit Pistons', 'San Antonio Spurs', 'Indiana Pacers', 'Sacramento Kings'], 'The Pistons beat the Lakers in five games.'],
  ['finals', 'M', 'In which years did the Miami Heat win their three championships?', ['2006, 2012, 2013', '2006, 2011, 2012', '2012, 2013, 2014', '2005, 2012, 2013'], 'Miami lost the 2011 and 2014 Finals.'],
  ['finals', 'H', 'Which player won seven NBA championships with three different teams?', ['Robert Horry', 'Derek Fisher', 'Steve Kerr', 'John Salley'], 'Horry won with the Rockets, Lakers and Spurs.'],
  ['finals', 'H', 'Which team won the first championship in league history, in 1947?', ['Philadelphia Warriors', 'Boston Celtics', 'Minneapolis Lakers', 'New York Knicks'], 'The Warriors won the first BAA title. The league became the NBA in 1949.'],
  ['finals', 'H', 'Who won Finals MVP in 2014?', ['Kawhi Leonard', 'Tim Duncan', 'Tony Parker', 'Manu Ginobili'], 'Leonard was 22 when the Spurs beat the Heat.'],
  // ---- draft ----
  ['draft', 'E', 'Who was the No. 1 pick in the 2023 NBA Draft?', ['Victor Wembanyama', 'Scoot Henderson', 'Brandon Miller', 'Amen Thompson'], 'The Spurs took Wembanyama first overall.'],
  ['draft', 'E', 'Who was the No. 1 pick in the 2025 NBA Draft?', ['Cooper Flagg', 'Dylan Harper', 'Ace Bailey', 'VJ Edgecombe'], 'The Mavericks took Flagg first overall out of Duke.'],
  ['draft', 'E', 'Who was the No. 1 pick in the 1996 NBA Draft?', ['Allen Iverson', 'Kobe Bryant', 'Ray Allen', 'Marcus Camby'], 'The 76ers took Iverson out of Georgetown.'],
  ['draft', 'E', 'Which team drafted Shaquille O\'Neal first overall in 1992?', ['Orlando Magic', 'Los Angeles Lakers', 'Charlotte Hornets', 'Miami Heat'], 'Shaq spent four seasons in Orlando before joining the Lakers.'],
  ['draft', 'M', 'Who was the No. 1 pick in the 2024 NBA Draft?', ['Zaccharie Risacher', 'Alex Sarr', 'Reed Sheppard', 'Stephon Castle'], 'The Hawks took Risacher, a French forward, first overall.'],
  ['draft', 'M', 'With which pick was Kobe Bryant drafted in 1996?', ['13th', '1st', '5th', '24th'], 'Charlotte drafted him 13th and traded him to the Lakers for Vlade Divac.'],
  ['draft', 'M', 'Which player was drafted second in 1984, one spot ahead of Michael Jordan?', ['Sam Bowie', 'Hakeem Olajuwon', 'Charles Barkley', 'John Stockton'], 'Portland took Bowie second. Houston took Olajuwon first.'],
  ['draft', 'M', 'Who was drafted ahead of Kevin Durant in 2007?', ['Greg Oden', 'Al Horford', 'Mike Conley', 'Joakim Noah'], 'Portland took Oden first and Seattle took Durant second.'],
  ['draft', 'M', 'Which team drafted Tim Duncan first overall in 1997?', ['San Antonio Spurs', 'Boston Celtics', 'Vancouver Grizzlies', 'Philadelphia 76ers'], 'Duncan played all 19 seasons in San Antonio.'],
  ['draft', 'M', 'Which team drafted Yao Ming first overall in 2002?', ['Houston Rockets', 'Chicago Bulls', 'Golden State Warriors', 'Memphis Grizzlies'], 'Yao played his whole career with the Rockets.'],
  ['draft', 'M', 'Who was the No. 1 pick in the 2020 NBA Draft?', ['Anthony Edwards', 'LaMelo Ball', 'James Wiseman', 'Tyrese Haliburton'], 'Minnesota took Edwards out of Georgia.'],
  ['draft', 'H', 'With which pick did the Nuggets draft Nikola Jokic in 2014?', ['41st', '15th', '27th', '58th'], 'Jokic went in the second round and became a three-time MVP.'],
  ['draft', 'H', 'With which pick did the Bucks draft Giannis Antetokounmpo in 2013?', ['15th', '1st', '9th', '32nd'], 'Giannis was a little-known teenager from Greece when Milwaukee took him 15th.'],
  ['draft', 'H', 'Manu Ginobili was drafted with which pick in 1999?', ['57th', '28th', '41st', '12th'], 'The Spurs took him late in the second round, and he won four titles in San Antonio.'],
  // ---- records & stats ----
  ['records', 'E', 'Who holds the record for most career three-pointers made?', ['Stephen Curry', 'Ray Allen', 'James Harden', 'Reggie Miller'], 'Curry passed Ray Allen for the record in December 2021.'],
  ['records', 'E', 'How many points did Kobe Bryant score against the Raptors in January 2006?', ['81', '70', '75', '62'], 'Bryant scored 81 against Toronto on Jan. 22, 2006.'],
  ['records', 'M', 'Who holds the record for most career steals?', ['John Stockton', 'Michael Jordan', 'Chris Paul', 'Gary Payton'], 'Stockton had 3,265 career steals.'],
  ['records', 'M', 'Who holds the record for most career rebounds?', ['Wilt Chamberlain', 'Bill Russell', 'Kareem Abdul-Jabbar', 'Moses Malone'], 'Chamberlain grabbed 23,924 rebounds.'],
  ['records', 'M', 'Who holds the record for most career blocked shots?', ['Hakeem Olajuwon', 'Dikembe Mutombo', 'Kareem Abdul-Jabbar', 'Mark Eaton'], 'Olajuwon blocked 3,830 shots.'],
  ['records', 'M', 'Who holds the record for most career triple-doubles?', ['Russell Westbrook', 'Oscar Robertson', 'Magic Johnson', 'Nikola Jokic'], 'Westbrook passed Oscar Robertson\'s 181 in 2021.'],
  ['records', 'M', 'Who was the first player to average a triple-double for a full season?', ['Oscar Robertson', 'Wilt Chamberlain', 'Magic Johnson', 'Russell Westbrook'], 'Robertson did it in 1961-62, and Westbrook was the next to do it, in 2016-17.'],
  ['records', 'M', 'Who holds the record for most All-Star selections?', ['LeBron James', 'Kareem Abdul-Jabbar', 'Kobe Bryant', 'Tim Duncan'], 'LeBron passed Kareem\'s 19 selections.'],
  ['records', 'M', 'What is the longest winning streak in NBA history?', ['33 games', '28 games', '27 games', '24 games'], 'The 1971-72 Lakers won 33 in a row.'],
  ['records', 'M', 'Which team had a 72-10 record in 1995-96?', ['Chicago Bulls', 'Los Angeles Lakers', 'Boston Celtics', 'Utah Jazz'], 'The Bulls\' 72 wins stood as the record until the 2015-16 Warriors won 73.'],
  ['records', 'H', 'What did Wilt Chamberlain average in points per game in 1961-62?', ['50.4', '44.8', '38.4', '55.2'], 'It is the highest scoring average for a season in NBA history.'],
  ['records', 'H', 'How many three-pointers did Stephen Curry make in 2015-16, a single-season record?', ['402', '354', '337', '386'], 'Curry made 402 threes in his unanimous MVP season.'],
  ['records', 'H', 'What is the most points Michael Jordan scored in a playoff game?', ['63', '55', '69', '58'], 'Jordan scored 63 at Boston in 1986, still the playoff record.'],
  ['records', 'H', 'Which team finished 7-59, the worst winning percentage in NBA history?', ['2011-12 Charlotte Bobcats', '1972-73 Philadelphia 76ers', '2015-16 Philadelphia 76ers', '1992-93 Dallas Mavericks'], 'The Bobcats won 7 of 66 games in the lockout-shortened season.'],
  ['records', 'H', 'Klay Thompson set the record for points in a quarter in 2015. How many did he score?', ['37', '29', '33', '41'], 'Thompson scored 37 in the third quarter against Sacramento on Jan. 23, 2015.'],
  ['records', 'H', 'Against which team did Wilt Chamberlain score 100 points in 1962?', ['New York Knicks', 'Boston Celtics', 'Los Angeles Lakers', 'Syracuse Nationals'], 'Chamberlain scored 100 against the Knicks on March 2, 1962, in Hershey, Pennsylvania.'],
  // ---- teams & league history ----
  ['teams', 'E', 'Which team plays its home games at Madison Square Garden?', ['New York Knicks', 'Brooklyn Nets', 'New Jersey Nets', 'Philadelphia 76ers'], 'The Knicks have played at the current Garden since 1968.'],
  ['teams', 'E', 'The Memphis Grizzlies started out in which city?', ['Vancouver', 'Seattle', 'Kansas City', 'St. Louis'], 'They moved from Vancouver to Memphis in 2001.'],
  ['teams', 'E', 'The Washington Wizards used to be called what?', ['Bullets', 'Generals', 'Capitals', 'Senators'], 'They became the Wizards in 1997.'],
  ['teams', 'E', 'Which team was called the New Jersey Nets before moving in 2012?', ['Brooklyn Nets', 'Toronto Raptors', 'Philadelphia 76ers', 'Charlotte Hornets'], 'The Nets moved to Brooklyn in 2012.'],
  ['teams', 'E', 'How many minutes is an NBA quarter?', ['12', '10', '15', '20'], 'NBA games have four 12-minute quarters. College and FIBA games use different formats.'],
  ['teams', 'M', 'The Utah Jazz moved to Salt Lake City from which city?', ['New Orleans', 'Kansas City', 'Memphis', 'Las Vegas'], 'The Jazz started in New Orleans and moved to Utah in 1979.'],
  ['teams', 'M', 'Before Sacramento, the Kings played in which city?', ['Kansas City', 'San Diego', 'St. Louis', 'Seattle'], 'The franchise also played in Rochester and Cincinnati before Kansas City.'],
  ['teams', 'M', 'The Lakers moved to Los Angeles from which city?', ['Minneapolis', 'Milwaukee', 'Detroit', 'Chicago'], 'The name comes from Minnesota, the "Land of 10,000 Lakes." The team moved west in 1960.'],
  ['teams', 'M', 'Which team changed its name from the Bobcats back to the Hornets in 2014?', ['Charlotte', 'New Orleans', 'Memphis', 'Oklahoma City'], 'The New Orleans franchise had become the Pelicans in 2013.'],
  ['teams', 'M', 'Which two teams joined the NBA as expansion teams in 1995?', ['Raptors and Grizzlies', 'Hornets and Heat', 'Magic and Timberwolves', 'Bobcats and Raptors'], 'Toronto and Vancouver joined for the 1995-96 season.'],
  ['teams', 'M', 'In which season did the NBA introduce the three-point line?', ['1979-80', '1967-68', '1984-85', '1976-77'], 'Chris Ford of the Celtics made the first NBA three-pointer.'],
  ['teams', 'M', 'How many seconds is the NBA shot clock?', ['24', '30', '35', '20'], 'The 24-second clock was introduced in 1954.'],
  ['teams', 'M', 'Which of these teams did NOT join the NBA from the ABA in 1976?', ['Chicago Bulls', 'Indiana Pacers', 'Denver Nuggets', 'San Antonio Spurs'], 'The Nets, Pacers, Nuggets and Spurs joined from the ABA. The Bulls were already in the NBA.'],
  ['teams', 'M', 'What is the name of the Chicago Bulls\' mascot?', ['Benny the Bull', 'Bango', 'Rocky', 'Harry the Hawk'], 'Bango is Milwaukee\'s mascot, Rocky is Denver\'s and Harry is Atlanta\'s.'],
  ['teams', 'M', 'Which company has made the NBA\'s official game ball since 2021-22?', ['Wilson', 'Spalding', 'Nike', 'Molten'], 'Wilson replaced Spalding, which had made the ball since 1983.'],
  ['teams', 'H', 'The Los Angeles Clippers franchise began in which city?', ['Buffalo', 'San Diego', 'Cincinnati', 'Seattle'], 'They started as the Buffalo Braves in 1970 and moved to San Diego in 1978.'],
  ['teams', 'H', 'The Atlanta Hawks played in which city before moving to Atlanta in 1968?', ['St. Louis', 'Milwaukee', 'Kansas City', 'Buffalo'], 'The Hawks also played in the Tri-Cities and Milwaukee before St. Louis.'],
  ['teams', 'H', 'The Detroit Pistons were founded in which city?', ['Fort Wayne', 'Toledo', 'Cleveland', 'Grand Rapids'], 'The Fort Wayne Pistons moved to Detroit in 1957.'],
  ['teams', 'H', 'Which franchise was the NBA\'s newest when it began play in 2004?', ['Charlotte Bobcats', 'New Orleans Hornets', 'Memphis Grizzlies', 'Oklahoma City Thunder'], 'The Bobcats were an expansion team. They became the Hornets again in 2014.'],
  ['teams', 'H', 'In which year did the BAA and NBL merge to form the NBA?', ['1949', '1946', '1954', '1961'], 'The Basketball Association of America started in 1946 and became the NBA after the 1949 merger.'],
  ['teams', 'H', 'The Golden State Warriors moved to the Bay Area from which city?', ['Philadelphia', 'Baltimore', 'Rochester', 'Syracuse'], 'They moved from Philadelphia to San Francisco in 1962.'],
  // ---- legends & nicknames ----
  ['legends', 'E', 'Which player was nicknamed "The Mailman"?', ['Karl Malone', 'Moses Malone', 'John Stockton', 'Charles Barkley'], 'Malone "always delivered" for the Utah Jazz.'],
  ['legends', 'E', 'Which player was nicknamed "The Answer"?', ['Allen Iverson', 'Tracy McGrady', 'Vince Carter', 'Stephon Marbury'], 'Iverson won the 2000-01 MVP and four scoring titles.'],
  ['legends', 'E', 'Which player was nicknamed "The Dream"?', ['Hakeem Olajuwon', 'David Robinson', 'Patrick Ewing', 'Dikembe Mutombo'], 'Olajuwon\'s footwork move is known as the "Dream Shake."'],
  ['legends', 'E', 'Which jersey numbers did Kobe Bryant wear with the Lakers?', ['8 and 24', '23 and 33', '8 and 32', '24 and 34'], 'The Lakers retired both numbers in 2017.'],
  ['legends', 'E', 'Which college did Stephen Curry attend?', ['Davidson', 'Duke', 'Virginia Tech', 'Gonzaga'], 'Curry led Davidson to the Elite Eight in 2008.'],
  ['legends', 'E', 'Which shot is Kareem Abdul-Jabbar famous for?', ['The skyhook', 'The fadeaway', 'The floater', 'The Euro step'], 'Kareem\'s skyhook was almost impossible to block.'],
  ['legends', 'E', 'Which country is Dirk Nowitzki from?', ['Germany', 'Austria', 'Netherlands', 'Switzerland'], 'Nowitzki was born in Wurzburg and played his whole NBA career in Dallas.'],
  ['legends', 'E', 'Which country is Nikola Jokic from?', ['Serbia', 'Croatia', 'Montenegro', 'Slovenia'], 'Jokic is from Sombor, Serbia.'],
  ['legends', 'M', 'Which jersey number did Michael Jordan wear when he first returned in 1995?', ['45', '12', '9', '33'], 'Jordan wore 45 when he came back from baseball, then switched back to 23.'],
  ['legends', 'M', 'Which player was nicknamed "The Admiral"?', ['David Robinson', 'Shaquille O\'Neal', 'Alonzo Mourning', 'Ben Wallace'], 'Robinson attended the U.S. Naval Academy before joining the Spurs.'],
  ['legends', 'M', 'Which player was nicknamed "The Big Fundamental"?', ['Tim Duncan', 'Kevin Garnett', 'Pau Gasol', 'David Robinson'], 'Shaquille O\'Neal gave Duncan the nickname.'],
  ['legends', 'M', 'Which player was nicknamed "The Glove"?', ['Gary Payton', 'Jason Kidd', 'Tony Allen', 'Dennis Johnson'], 'Payton won Defensive Player of the Year in 1995-96 with the SuperSonics.'],
  ['legends', 'M', 'Which player was called "The Round Mound of Rebound"?', ['Charles Barkley', 'Moses Malone', 'Shawn Kemp', 'Wes Unseld'], 'Barkley led the league in rebounding in 1986-87.'],
  ['legends', 'M', 'Which college did Magic Johnson lead to the 1979 national title?', ['Michigan State', 'Indiana State', 'North Carolina', 'UCLA'], 'Michigan State beat Larry Bird\'s Indiana State in the final.'],
  ['legends', 'M', 'Which college did Larry Bird play for?', ['Indiana State', 'Indiana', 'Purdue', 'Kentucky'], 'Bird took Indiana State to the 1979 national championship game.'],
  ['legends', 'M', 'Which college did Kevin Durant play for?', ['Texas', 'Kansas', 'Maryland', 'Georgetown'], 'Durant played one season at Texas and was the national player of the year.'],
  ['legends', 'M', 'In which city did the 1992 "Dream Team" win Olympic gold?', ['Barcelona', 'Atlanta', 'Seoul', 'Sydney'], 'The Dream Team won its games by an average of nearly 44 points.'],
  ['legends', 'H', 'Who was the only college player on the 1992 Dream Team?', ['Christian Laettner', 'Shaquille O\'Neal', 'Grant Hill', 'Bobby Hurley'], 'Laettner had just finished his senior season at Duke.'],
  ['legends', 'H', 'Which minor league baseball team did Michael Jordan play for in 1994?', ['Birmingham Barons', 'Chicago White Sox', 'Durham Bulls', 'Nashville Sounds'], 'He played for the White Sox\' Double-A affiliate.'],
  ['legends', 'H', 'Which player was nicknamed "Chocolate Thunder"?', ['Darryl Dawkins', 'Shawn Kemp', 'Dominique Wilkins', 'Larry Nance'], 'Dawkins was famous for shattering backboards with the 76ers.'],
  ['legends', 'H', 'Which country is Manu Ginobili from?', ['Argentina', 'Brazil', 'Spain', 'Italy'], 'Ginobili also led Argentina to Olympic gold in 2004.'],
];
const QUIZ_CATS = { awards: 'MVPs & Awards', finals: 'Champions & Finals', draft: 'NBA Draft', records: 'Records & Stats', teams: 'Teams & History', legends: 'Legends & Nicknames' };

(function () {
  const app = typeof document !== 'undefined' && document.getElementById('quiz-app');
  if (!app) return;
  const PER = { E: 3, M: 4, H: 3 }; // daily quiz: 10 questions, easy -> hard
  const now = new Date();
  const todayNo = Math.max(1, Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 0, 1)) / 86400000) + 1);
  const req = parseInt(new URLSearchParams(location.search).get('day'), 10);
  const isArchive = Number.isInteger(req) && req >= 1 && req < todayNo;
  const dayNo = isArchive ? req : todayNo;
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayKey = key(now);
  const pad = n => String(n).padStart(3, '0');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffled(arr, r) { const a = arr.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }
  const pool = d => QUIZ_BANK.map((q, n) => n).filter(n => QUIZ_BANK[n][1] === d);

  // daily set: rotates through each difficulty pool without repeats inside a cycle
  function dailySet(day) {
    const out = [];
    ['E', 'M', 'H'].forEach((d, di) => {
      const p = pool(d), k = PER[d], cycleLen = Math.floor(p.length / k);
      const perm = shuffled(p, rng(Math.floor((day - 1) / cycleLen) * 7919 + di * 104729 + 17));
      const s = ((day - 1) % cycleLen) * k;
      out.push(...perm.slice(s, s + k));
    });
    return out;
  }
  function categorySet(cat) {
    const order = { E: 0, M: 1, H: 2 };
    const p = QUIZ_BANK.map((q, n) => n).filter(n => QUIZ_BANK[n][0] === cat);
    return shuffled(p, Math.random).slice(0, 10).sort((a, b) => order[QUIZ_BANK[a][1]] - order[QUIZ_BANK[b][1]]);
  }

  const streak = () => JSON.parse(localStorage.getItem('nbaquiz-streak') || '{}');
  function saveStreak() {
    const s = streak();
    if (s.lastPlayed === todayKey) return s.current || 0;
    const y = key(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const current = s.lastPlayed === y ? (s.current || 0) + 1 : 1;
    localStorage.setItem('nbaquiz-streak', JSON.stringify({ current, best: Math.max(current, s.best || 0), lastPlayed: todayKey }));
    return current;
  }

  let mode, set, i, score, log, label, answered, optR;
  function start(m, cat) {
    mode = m; i = 0; score = 0; log = []; answered = false;
    if (m === 'daily') { set = dailySet(dayNo); label = `NBA QUIZ #${pad(dayNo)}${isArchive ? ' · PAST QUIZ' : ''}`; optR = rng(dayNo * 31337); }
    else { set = categorySet(cat); label = `CATEGORY · ${QUIZ_CATS[cat].toUpperCase()}`; optR = Math.random; }
    render();
  }
  const stat = (v, l) => `<div class="daily-grid-stat"><span class="daily-grid-stat-value">${v}</span><span class="daily-grid-stat-label">${l}</span></div>`;
  function render() {
    if (i >= set.length) return finish();
    const q = QUIZ_BANK[set[i]];
    const opts = shuffled(q[3], optR);
    app.innerHTML = `<span class="font-label-caps text-primary-fixed text-[11px] tracking-widest opacity-80">${label}</span>
<div class="quiz-stats">${stat(`${i + 1}/${set.length}`, 'QUESTION')}${stat(score, 'SCORE')}${stat(streak().current || 0, 'DAY STREAK 🔥')}</div>
<div class="quiz-meta"><span class="quiz-chip quiz-d-${q[1]}">${{ E: 'EASY', M: 'MEDIUM', H: 'HARD' }[q[1]]}</span><span class="quiz-chip">${esc(QUIZ_CATS[q[0]])}</span></div>
<p class="quiz-q">${esc(q[2])}</p>
<div class="quiz-opts">${opts.map(o => `<button type="button" class="quiz-opt" data-ok="${o === q[3][0] ? 1 : 0}">${esc(o)}</button>`).join('')}</div>
<p class="quiz-why" aria-live="polite"></p>
<div class="quiz-row"><button type="button" class="daily-grid-btn-primary quiz-next" hidden>${i === set.length - 1 ? 'SEE YOUR SCORE' : 'NEXT QUESTION'}</button></div>`;
    answered = false;
    app.querySelectorAll('.quiz-opt').forEach(b => b.addEventListener('click', () => pick(b, q)));
    app.querySelector('.quiz-next').addEventListener('click', () => { i++; render(); });
  }
  function pick(b, q) {
    if (answered) return;
    answered = true;
    const ok = b.dataset.ok === '1';
    if (ok) score++;
    log.push(ok);
    app.querySelectorAll('.quiz-opt').forEach(x => { x.disabled = true; if (x.dataset.ok === '1') x.classList.add('is-right'); });
    if (!ok) b.classList.add('is-wrong');
    app.querySelector('.quiz-why').innerHTML = `<strong>${ok ? 'Correct!' : `The answer is ${esc(q[3][0])}.`}</strong> ${esc(q[4])}`;
    app.querySelectorAll('.daily-grid-stat-value')[1].textContent = score;
    const n = app.querySelector('.quiz-next'); n.hidden = false; n.focus({ preventScroll: true });
  }
  const emoji = () => log.map(x => (x ? '🟩' : '🟥')).join('');
  function shareText() {
    const head = mode === 'daily' ? `NBA Quiz #${pad(dayNo)}` : `NBA Quiz · ${QUIZ_CATS[QUIZ_BANK[set[0]][0]]}`;
    return `${head}: ${score}/${set.length}\n${emoji()}\nnba-grid.com/nba-quiz/`;
  }
  function finish(alreadyDone) {
    let st = streak().current || 0;
    if (mode === 'daily' && !isArchive && !alreadyDone) {
      if (!localStorage.getItem('nbaquiz-day-' + dayNo)) localStorage.setItem('nbaquiz-day-' + dayNo, JSON.stringify({ score, log }));
      st = saveStreak();
    }
    const msg = score === set.length ? 'Perfect score. Hall of Fame stuff.' : score >= 8 ? 'All-NBA level.' : score >= 5 ? 'Solid rotation player.' : 'Rough night. Run it back tomorrow.';
    app.innerHTML = `<span class="font-label-caps text-primary-fixed text-[11px] tracking-widest opacity-80">${label}</span>
<p class="quiz-final">${score}/${set.length}</p>
<p class="quiz-emoji">${emoji()}</p>
<p class="quiz-msg">${msg}${mode === 'daily' && !isArchive ? ` Day streak: ${st} 🔥` : ''}</p>
<div class="quiz-row"><button type="button" class="daily-grid-btn-primary quiz-share">SHARE RESULT</button>
<button type="button" class="daily-grid-btn-ghost quiz-again">${mode === 'daily' ? 'PLAY AGAIN' : 'NEW QUESTIONS'}</button></div>
<p class="quiz-status" aria-live="polite"></p>
<p class="quiz-more">Want more? Pick a category below, replay a past quiz, or try today's <a href="/nba-connections/#play">NBA Connections</a>.</p>`;
    app.querySelector('.quiz-share').addEventListener('click', () => {
      const t = shareText();
      if (navigator.clipboard) navigator.clipboard.writeText(t).catch(() => {});
      if (navigator.share) navigator.share({ text: t }).catch(() => {});
      app.querySelector('.quiz-status').textContent = 'RESULT COPIED. SHARE IT!';
    });
    app.querySelector('.quiz-again').addEventListener('click', () => start(mode, mode === 'daily' ? null : QUIZ_BANK[set[0]][0]));
  }

  document.querySelectorAll('[data-quiz-cat]').forEach(b => b.addEventListener('click', () => {
    start('cat', b.dataset.quizCat);
    document.getElementById('play').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  const past = document.getElementById('quiz-past'); // relabel past quizzes with the player's local dates
  if (past) {
    const items = isArchive ? ['<li><a href="/nba-quiz/#play">Back to today\'s quiz</a></li>'] : [];
    for (let n = todayNo - 1; n >= Math.max(1, todayNo - 7); n--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (todayNo - n));
      items.push(`<li><a href="/nba-quiz/?day=${n}#play">NBA Quiz #${pad(n)}</a> · ${d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</li>`);
    }
    past.innerHTML = items.join('');
  }
  const done = !isArchive && JSON.parse(localStorage.getItem('nbaquiz-day-' + dayNo) || 'null');
  if (done) { mode = 'daily'; set = dailySet(dayNo); score = done.score; log = done.log; label = `NBA QUIZ #${pad(dayNo)} · PLAYED TODAY`; finish(true); }
  else start('daily');
})();
