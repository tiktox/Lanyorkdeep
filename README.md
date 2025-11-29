# Buscador de Negocios sin Página Web

## Instalación Segura

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar API Key:**
   - La API key está protegida en el archivo `.env`
   - NUNCA subas el archivo `.env` a repositorios públicos

3. **Iniciar servidor:**
   ```bash
   npm start
   ```

4. **Acceder a la aplicación:**
   - http://localhost:3000

## Medidas de Seguridad Implementadas

✅ **API Key protegida** - Almacenada en variables de entorno
✅ **Rate limiting** - Máximo 10 requests por minuto por IP
✅ **Validación de entrada** - Previene inyecciones
✅ **CORS restringido** - Solo localhost permitido
✅ **Datos filtrados** - Remueve información sensible
✅ **No exposición** - API key nunca llega al navegador

## Archivos de Seguridad

- `.env` - Contiene la API key (NO COMPARTIR)
- `.gitignore` - Protege archivos sensibles
- `proxy-server.js` - Servidor seguro con validaciones