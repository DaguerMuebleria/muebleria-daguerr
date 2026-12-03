# Mueblería Daguerr

Catálogo público + panel de administración, publicado con GitHub Pages (Source: Deploy from a branch → main / root).

```
index.html            Catálogo        → muebleriadaguerr.com
admin/index.html      Panel admin     → muebleriadaguerr.com/admin
assets/css|js|fonts|img
  js/config.js        ÚNICO lugar con URL y anon key de Supabase y el WhatsApp
CNAME                 Dominio personalizado (no borrar)
backend/supabase/schema.sql   Tablas, RLS y permisos de fotos (se ejecuta en Supabase, no se publica como página)
```

## Seguridad
La anon key de Supabase es pública por diseño (cualquier sitio estático la expone). La protección real son las políticas RLS de `schema.sql` + login del admin.
1. Ejecuta `backend/supabase/schema.sql` en Supabase > SQL Editor.
2. Authentication > Sign In / Providers: desactiva "Allow new users to sign up".
3. Nunca pongas la `service_role` key en este repo.
