# Mueblería Daguerr

Catálogo público + panel de administración.

```
frontend/              Lo que se publica en GitHub Pages
  index.html           Catálogo (muebleriadaguerr.com)
  admin/index.html     Panel admin (muebleriadaguerr.com/admin/)
  assets/css|js|fonts|img
    js/config.js       ÚNICO lugar con URL y anon key de Supabase, y el WhatsApp
    js/supabase-client.js, utils.js   Compartidos por las dos páginas
backend/supabase/schema.sql   Tablas, RLS y permisos de fotos
.github/workflows/deploy.yml  Publica frontend/ en cada push a main
```

## Cómo funciona
GitHub Pages solo sirve archivos estáticos, así que el backend es **Supabase** (base de datos, login y almacenamiento de fotos).
El navegador habla directo con Supabase. La anon key es pública por diseño; lo que protege los datos son las políticas RLS de `schema.sql`.
Nunca pongas la `service_role` key en este repo.

## Checklist de seguridad (Supabase)
1. Ejecuta `backend/supabase/schema.sql` en el SQL Editor.
2. Authentication > Sign In / Providers: desactiva "Allow new users to sign up". Si no, cualquiera podría registrarse y editar productos.
3. Authentication > Policies: borra políticas viejas que permitan escribir al rol `anon`.

## Publicar
Settings > Pages > Source: **GitHub Actions**. Cada push a `main` publica la carpeta `frontend/`.

## Probar en local
`npx serve frontend` y abre http://localhost:3000
