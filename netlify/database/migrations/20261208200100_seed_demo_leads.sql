-- Demo data only. Every person, company, email and phone number below is fictional.
-- These leads arrive untriaged; FormPilot runs the AI triage on them through AI Gateway.

INSERT INTO leads (created_at, source, form_name, name, email, phone, company, message, status, replied_at, closed_at) VALUES
(now() - interval '2 hours', 'demo', 'contact', 'Ricardo Pierre-Louis', 'ricardo@example.com', '+509 3000 0101', 'Marché Soleil',
 $$Bonjour, je gère trois supermarchés à Pétion-Ville et je voudrais accepter les cartes et les paiements mobiles à la caisse. Quels sont vos frais et combien de temps faut-il pour l'installation ? Nous voulons être prêts avant les fêtes.$$, 'new', NULL, NULL),

(now() - interval '3 hours', 'demo', 'contact', 'Nadège Joseph', 'nadege.j@example.com', '+509 3000 0102', NULL,
 $$Bonjou, mwen gen yon ti biznis manje sou entènèt. Mwen ta renmen kliyan yo ka peye m ak kat oswa ak telefòn yo. Èske nou ka ede m? Mwen bezwen sa avan Nwèl.$$, 'new', NULL, NULL),

(now() - interval '5 hours', 'demo', 'contact', 'Daniel Okafor', 'daniel@example.com', '+1 305 555 0103', 'Shiftly',
 $$Hi! I'm finishing a scheduling app for salons in the Caribbean and want to take subscription payments through your API. We expect around 2,000 transactions a month at launch. Can I get sandbox keys this week? Docs link would help too.$$, 'new', NULL, NULL),

(now() - interval '7 hours', 'demo', 'contact', 'Lucía Fernández', 'lucia@example.com', '+1 809 555 0104', 'Hotel Brisa Azul',
 $$Hola, tenemos un hotel boutique en Punta Cana y queremos recibir pagos de huéspedes desde el extranjero en dólares. ¿Ofrecen enlaces de pago o una página de pago? ¿Cuál es la comisión?$$, 'new', NULL, NULL),

(now() - interval '8 hours', 'demo', 'contact', 'SEO Masters Pro', 'offers@example.com', NULL, 'SEO Masters Pro',
 $$Boost your Google ranking by 300% in 7 days!!! Cheap backlinks, guaranteed first page. Reply now for a 90% discount, limited offer!!!$$, 'new', NULL, NULL),

(now() - interval '10 hours', 'demo', 'contact', 'Sabine Étienne', 'sabine.e@example.com', '+509 3000 0106', 'Boutique Ibo',
 $$Bonjour, le paiement d'un client fait hier soir n'apparaît pas dans mon tableau de bord. Référence 88213, montant 4 500 HTG. Pouvez-vous vérifier ? Le client a bien été débité.$$, 'new', NULL, NULL),

(now() - interval '20 hours', 'demo', 'contact', 'Marcus Bell', 'marcus@example.com', '+1 954 555 0107', 'Northside Digital',
 $$We're a small web agency in Fort Lauderdale building sites for Caribbean businesses. We'd like to become a reseller or referral partner and add your payments to our client projects. Who should we talk to?$$, 'new', NULL, NULL),

(now() - interval '1 day 2 hours', 'demo', 'contact', 'Jean-Robert Célestin', 'jrcelestin@example.com', '+509 3000 0108', NULL,
 $$Konbyen frè nou pran pou chak tranzaksyon? E èske gen frè chak mwa tou?$$, 'new', NULL, NULL),

(now() - interval '1 day 5 hours', 'demo', 'contact', 'Kezia Thompson', 'kezia.t@example.com', '+1 617 555 0109', NULL,
 $$I live in Boston and pay my mom's bills in Cap-Haïtien every month. Can I use your service to pay her electricity and school fees directly from here with my US card?$$, 'new', NULL, NULL),

(now() - interval '1 day 9 hours', 'demo', 'contact', 'Crypto Yield Bot', 'win@example.com', NULL, NULL,
 $$Congratulations! Your business wallet was selected for a 5 BTC airdrop. Connect your wallet at the link to claim before midnight.$$, 'new', NULL, NULL),

(now() - interval '2 days', 'demo', 'contact', 'Sœur Marie-Claude Augustin', 'direction@example.com', '+509 3000 0111', 'Collège Sainte-Anne',
 $$Bonjour, notre école compte 600 élèves et beaucoup de parents vivent à l'étranger. Nous aimerions qu'ils puissent payer la scolarité en ligne, avec un reçu automatique. Pouvons-nous organiser une démonstration ?$$, 'new', NULL, NULL),

(now() - interval '2 days 4 hours', 'demo', 'contact', 'Priya Nair', 'priya@example.com', '+1 786 555 0112', 'Tropic Ticketing',
 $$Our payment webhook started returning 401 errors this morning and orders are stuck as pending. Nothing changed on our side. This is blocking sales for an event this weekend, please help ASAP.$$, 'new', NULL, NULL),

(now() - interval '3 days', 'demo', 'contact', 'Andrés Molina', 'andres.m@example.com', NULL, NULL,
 $$¿Puedo usar su servicio si mi negocio está registrado en República Dominicana pero vendo a clientes en Haití?$$, 'new', NULL, NULL),

(now() - interval '3 days 6 hours', 'demo', 'contact', 'Fabiola Desir', 'fabiola@example.com', '+1 305 555 0114', 'Kompa Nights Miami',
 $$We're selling tickets for a New Year's Eve concert (about 1,200 seats) and want buyers in Haiti and the US to pay online. We need it live by December 20. Can you do it and what does it cost?$$, 'replied', now() - interval '3 days', NULL),

(now() - interval '4 days', 'demo', 'contact', 'Wesner Baptiste', 'wesner@example.com', '+509 3000 0115', 'Pharmacie Baptiste',
 $$Kliyan mwen yo di yo pa ka peye sou sit la depi maten. Bouton peye a pa reponn. Tanpri ede nou rapidman.$$, 'replied', now() - interval '3 days 20 hours', NULL),

(now() - interval '5 days', 'demo', 'contact', 'Claire Moreau', 'claire.moreau@example.com', '+33 6 00 00 01 16', 'Fonds Solidaire Caraïbes',
 $$Bonjour, nous sommes une organisation de microfinance et cherchons un partenaire pour verser des microcrédits et collecter les remboursements par mobile. Seriez-vous ouverts à un partenariat ?$$, 'won', now() - interval '4 days 18 hours', now() - interval '2 days'),

(now() - interval '6 days', 'demo', 'contact', 'Tom Becker', 'tom.b@example.com', NULL, 'Becker Imports',
 $$Do you support payouts to suppliers in Europe? We import goods to Haiti and pay vendors in euros.$$, 'lost', now() - interval '5 days 20 hours', now() - interval '4 days');

INSERT INTO lead_events (lead_id, at, kind, detail)
SELECT id, created_at, 'received', 'Form submission received' FROM leads;

INSERT INTO lead_events (lead_id, at, kind, detail)
SELECT id, replied_at, 'status', 'Marked as replied' FROM leads WHERE replied_at IS NOT NULL;

INSERT INTO lead_events (lead_id, at, kind, detail)
SELECT id, closed_at, 'status', CASE WHEN status = 'won' THEN 'Marked as won' ELSE 'Marked as lost' END FROM leads WHERE closed_at IS NOT NULL;
