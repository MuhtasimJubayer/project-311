-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 18, 2026 at 01:21 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `codmobile_users`
--

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `tag` varchar(30) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('admin','user') NOT NULL DEFAULT 'user',
  `created` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `username`, `tag`, `password_hash`, `role`, `created`) VALUES
(1, 'codm_admin', 'ADM01', '$2y$10$VsW3ENREoosnVRnOFC/WdOjWvD7bEWHcrHvMdsLWgAkUv510bh8/C', 'admin', '2026-12-11 00:23:58'),
(2, 'ghost_mod', 'MOD02', '$2y$10$bwkV0p4sP3LH3VZZ64GBA.SRNBtAho54ToW1UV7.gcL.DdufREwRW', 'user', '2026-12-11 00:23:58'),
(3, 'viper_slayer', 'PLY03', '$2y$10$q9cGf4JQCZOvbp43CktieeHoQAwtxfl.TA6fH2b/Qc9QHRBygJF0K', 'user', '2026-12-11 00:23:58'),
(9, 'forsen', 'for', '$2y$10$LFrQ7jCITdg8WUbqe5ooUOqQL7XeiPGm0mVMbCsk4Z2JnAlHNFihW', 'user', '2026-12-17 00:30:06');

-- --------------------------------------------------------

--
-- Table structure for table `user_layouts`
--

CREATE TABLE `user_layouts` (
  `user_id` int(11) NOT NULL,
  `layout_name` varchar(100) NOT NULL,
  `controll_style` enum('2-Finger','3-Finger','4-Finger Claw','5-Finger+') NOT NULL,
  `hud_share_code` varchar(100) DEFAULT NULL,
  `layout_image` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_layouts`
--

INSERT INTO `user_layouts` (`user_id`, `layout_name`, `controll_style`, `hud_share_code`, `layout_image`) VALUES
(1, 'Admin MP Claw', '4-Finger Claw', 'CODM-HUD-ADM01-MP', 'layouts/adm01_mp_claw.png'),
(2, 'Mod Hybrid HUD', '3-Finger', 'CODM-HUD-MOD02-BR', 'layouts/mod02_3finger.png'),
(3, 'Aggressive 5-Finger', '5-Finger+', 'CODM-HUD-PLY03-5F', 'layouts/ply03_5finger.png');

-- --------------------------------------------------------

--
-- Table structure for table `user_profiles`
--

CREATE TABLE `user_profiles` (
  `user_id` int(11) NOT NULL,
  `in_game_uid` varchar(50) NOT NULL,
  `fav_gun_class` enum('Assault','SMG','LMG','Shotgun','Sniper','Marksman') DEFAULT NULL,
  `region` varchar(50) DEFAULT NULL,
  `bio` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_profiles`
--

INSERT INTO `user_profiles` (`user_id`, `in_game_uid`, `fav_gun_class`, `region`, `bio`) VALUES
(1, '6741000000000000001', 'Assault', 'South Asia', 'Community creator testing recoil beams and loadout balance.'),
(2, '6741000000000000002', 'Sniper', 'South Asia', 'Moderator keeping builds clean, accurate, and ranked-ready.'),
(3, '6741000000000000003', 'SMG', 'South Asia', 'Aggressive entry fragger focused on fast movement and hardpoint.');

-- --------------------------------------------------------

--
-- Table structure for table `user_settings`
--

CREATE TABLE `user_settings` (
  `user_id` int(11) NOT NULL,
  `theme_mode` enum('dark','light') NOT NULL DEFAULT 'dark',
  `gyroscope_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `recc_device` varchar(100) DEFAULT NULL,
  `ads_sensitivity` int(11) DEFAULT NULL,
  `Settings_code` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_settings`
--

INSERT INTO `user_settings` (`user_id`, `theme_mode`, `gyroscope_enabled`, `recc_device`, `ads_sensitivity`, `Settings_code`) VALUES
(1, 'dark', 0, 'ROG Phone / 120Hz Flagship', 110, 9001000000000001),
(2, 'dark', 1, 'iPad Pro / Mid-Range 90Hz', 95, 9001000000000002),
(3, 'light', 1, 'RedMagic / High-FPS Phone', 125, 9001000000000003);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `uq_username_tag` (`username`,`tag`);

--
-- Indexes for table `user_layouts`
--
ALTER TABLE `user_layouts`
  ADD PRIMARY KEY (`user_id`,`layout_name`),
  ADD UNIQUE KEY `hud_share_code` (`hud_share_code`),
  ADD KEY `fk_layouts_user` (`user_id`);

--
-- Indexes for table `user_profiles`
--
ALTER TABLE `user_profiles`
  ADD PRIMARY KEY (`in_game_uid`),
  ADD KEY `fk_user_profiles_user` (`user_id`);

--
-- Indexes for table `user_settings`
--
ALTER TABLE `user_settings`
  ADD PRIMARY KEY (`Settings_code`),
  ADD KEY `fk_user_settings_user` (`user_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `user_layouts`
--
ALTER TABLE `user_layouts`
  ADD CONSTRAINT `fk_layouts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `user_profiles`
--
ALTER TABLE `user_profiles`
  ADD CONSTRAINT `fk_user_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `user_settings`
--
ALTER TABLE `user_settings`
  ADD CONSTRAINT `fk_user_settings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
