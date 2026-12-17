<?php
$db = new mysqli('127.0.0.1', 'root', '', 'codmobile_loadouts') 
    or die('Error connecting to MySQL server.');

    mysqli_set_charset($db, 'utf8');
?>