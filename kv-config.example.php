<?php
/*
 * OPTIONAL – only needed if you want MySQL instead of the built-in SQLite file.
 * Kathiyawadi Village – server settings for the lead system.
 *
 * HOW TO USE (one time, in Hostinger hPanel):
 *  1. Databases -> MySQL Databases: create a database + user. Note the
 *     database name, username and password (they look like u123456789_kv).
 *  2. File Manager: go to  domains/kathiyawadivillage.com/
 *     (the folder that CONTAINS public_html - NOT inside public_html).
 *  3. Create a new file there named  kv-config.php  and paste this file's
 *     contents, then fill in the values below and save.
 *
 * Keeping it outside public_html means nobody can open it from the web, and
 * Git deploys never touch or overwrite it. Never commit the real file.
 */

return [
    // MySQL database (from hPanel -> Databases)
    'db_host' => 'localhost',
    'db_name' => 'u000000000_kv',
    'db_user' => 'u000000000_kv',
    'db_pass' => 'CHANGE-ME',

    // Owner Dashboard login (kathiyawadivillage.com/lead-dashboard)
    // Use a long password that you don't use anywhere else.
    'owner_email'    => 'info@kathiyawadivillage.com',
    'owner_password' => 'CHANGE-ME',
];
