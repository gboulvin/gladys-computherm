# Computherm

Controle desde Gladys sus termostatos Wi-Fi Computherm serie B (B300, B300RF, B400RF) a través de la nube Computherm.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Computherm** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración**, introduzca el correo y la contraseña de su cuenta de la aplicación Computherm serie B y guarde. **Probar la cuenta** comprueba la conexión. La integración solo usa la nube: los termostatos deben estar en línea en la aplicación Computherm. La contraseña se guarda como secreto y nunca se registra.

## Uso

Lance una búsqueda: cada termostato de la cuenta aparece con su temperatura, su consigna (modificable) y un estado de calefacción de solo lectura. Los valores se actualizan una vez por minuto. Cambiar la consigna pasa el termostato a modo manual.

## Escenas y paneles

- **Disparadores**: _Calefacción cambiada_ (el termostato ha iniciado o detenido la calefacción) y _Termostato sin conexión_.
- **Acciones**: _Ajustar la temperatura objetivo_, _Cambiar el modo del termostato_ (apagado, manual, programa) y _Actualizar los termostatos_.
- **Widget**: _Termostatos_ muestra temperatura, consigna y calefacción de cada termostato, con un botón de actualización.

Nota: los valores provienen de la API REST de la nube y no se envían en tiempo real.
