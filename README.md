<div align="center">
  <a href="https://codewax.dev"><img src="https://codewax.dev/brand/codewax-logo.svg" alt="codewax.dev" width="260"></a>
  <h1>codewax.dev — Hotel Platform</h1>
  <p><strong>A hotel booking and property-management platform for modern hospitality businesses.</strong></p>
  <p>Booking engine • Property operations • Guest experience • Hotel administration</p>
</div>

---

## About

**codewax.dev** is the product brand for this hotel platform. This repository contains a customized distribution built on the QloApps open-source hotel-reservation codebase, with its underlying functionality and applicable third-party components retained.

The goal is to provide hotels with a unified foundation to publish their property, manage room inventory, receive reservations, and operate guest-facing services.

## Technical requirements

- **Web server:** Apache, Nginx, or Microsoft IIS
- **PHP:** 8.2–8.5 (confirm compatibility with the selected release and extensions)
- **Database:** MySQL 5.7–8.4
- **PHP extensions:** PDO_MySQL, cURL, OpenSSL, SOAP, GD, SimpleXML, DOM, Zip, Phar
- **PHP configuration:** memory_limit 128M or higher, upload_max_filesize 16M or higher, max_execution_time 500, allow_url_fopen enabled

## Installation

This is a PHP/MySQL application. Deploy it to a PHP-compatible hosting environment with a MySQL database; it is not a standard Node.js or Next.js Vercel deployment.

1. Provision a supported PHP web server and MySQL database.
2. Configure the web root, PHP extensions, and writable application directories.
3. Create the database and run the application installer.
4. Configure the public site URL, SSL, mail, payment providers, and backups.
5. Set the hotel name and guest-facing logo in the application’s shop settings.

## Branding

- Product brand: **codewax.dev**
- Website: https://codewax.dev
- Product UI and marketing assets should use the codewax.dev identity.
- Keep upstream copyright, license files, notices, and third-party module licenses intact.

## Open-source notices

This project is based on QloApps and includes upstream components from QloApps, PrestaShop, Webkul, and other contributors. **The codewax.dev product branding does not change the ownership or licensing of those upstream components.**

QloApps Core is distributed under OSL-3.0. Webkul-authored modules and other included modules may carry separate applicable licenses (including AFL-3.0). Preserve each component's original license and notices. See [LICENSE.md](LICENSE.md) and the license files within module directories.

- Upstream project: https://github.com/Qloapps/QloApps
- QloApps installation guide: https://qloapps.com/install-qloapps/
- QloApps documentation: https://docs.qloapps.com/
- QloApps Docker image: https://hub.docker.com/r/webkul/qloapps_docker

## Security

Do not publish credentials, database dumps, API keys, or customer data in this repository. Report security issues privately to the repository maintainers.

---

© codewax.dev. Product branding and customization by codewax.dev; upstream components remain subject to their respective licenses.
