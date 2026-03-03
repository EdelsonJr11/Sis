INSERT INTO users (name, email, password_hash, role, active)
VALUES
  ('Administrador', 'admin@ifpi.local', 'pbkdf2$120000$d0a7c2f5f3b67b2f6ef88df0e6d8bb42$c3410971da29ae0ba31c60cfa3bcc1e4db29442c8bd7f36969e0609719e6959f', 'admin', TRUE),
  ('Coordenadora', 'coordenacao@ifpi.local', 'pbkdf2$120000$95f89d7f7e8c12bca94b9f1eb2f7f6ef$3234db59693552fb7bf4c6c9a1ce2e90ca6b7efe6a993780b0ecd23d5ffad320', 'coordenador', TRUE),
ON CONFLICT (email) DO NOTHING;

INSERT INTO rooms (name, code, room_type, location, capacity, active, created_by)
VALUES
  ('Laboratorio de Informatica 01', 'LAB-01', 'laboratorio', 'Bloco A', 30, TRUE, (SELECT id FROM users WHERE email = 'admin@ifpi.local')),
  ('Laboratorio de Redes', 'LAB-REDES', 'laboratorio', 'Bloco B', 25, TRUE, (SELECT id FROM users WHERE email = 'admin@ifpi.local')),
  ('Sala de Aula 201', 'SALA-201', 'sala', 'Bloco C', 40, TRUE, (SELECT id FROM users WHERE email = 'admin@ifpi.local'))
ON CONFLICT (code) DO NOTHING;
