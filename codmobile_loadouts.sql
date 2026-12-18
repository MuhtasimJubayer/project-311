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
-- Database: `codmobile_loadouts`
--

-- --------------------------------------------------------

--
-- Table structure for table `attachments`
--

CREATE TABLE `attachments` (
  `attachment_id` int(11) NOT NULL,
  `code` varchar(50) NOT NULL,
  `name` varchar(100) NOT NULL,
  `category` varchar(50) NOT NULL,
  `slot` int(11) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `attachments`
--

INSERT INTO `attachments` (`attachment_id`, `code`, `name`, `category`, `slot`) VALUES
(1, 'MUZ-MONO', 'Monolithic Suppressor', 'Muzzle (Slot 1)', 1),
(2, 'MUZ-TAC', 'Tactical Suppressor', 'Muzzle (Slot 1)', 1),
(3, 'BRL-MARK', 'OWC Marksman Barrel', 'Barrel (Slot 2)', 2),
(4, 'BRL-LIGHT', 'MIP Light Barrel (Short)', 'Barrel (Slot 2)', 2),
(5, 'OPT-RDS1', 'Classic Red Dot Sight', 'Optic (Slot 3)', 3),
(6, 'OPT-HOLO1', 'Holographic Sight 1', 'Optic (Slot 3)', 3),
(7, 'STK-NO', 'No Stock', 'Stock (Slot 4)', 4),
(8, 'STK-SKEL', 'YKM Combat Stock', 'Stock (Slot 4)', 4),
(9, 'UB-RANGER', 'Ranger Foregrip', 'Underbarrel (Slot 5)', 5),
(10, 'UB-STRIKE', 'Strike Foregrip', 'Underbarrel (Slot 5)', 5),
(11, 'MAG-EXTA', 'Extended Mag A', 'Ammunition (Slot 6)', 6),
(12, 'GRIP-GRAN', 'Granulated Grip Tape', 'Rear Grip (Slot 7)', 7),
(13, 'PERK-FMJ', 'FMJ', 'Perk (Slot 8)', 8),
(14, 'PERK-SLH', 'Sleight of Hand', 'Perk (Slot 8)', 8);

-- --------------------------------------------------------

--
-- Table structure for table `builds`
--

CREATE TABLE `builds` (
  `build_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `gun_id` int(11) NOT NULL,
  `community_id` int(11) DEFAULT NULL,
  `title` varchar(150) NOT NULL,
  `share_code` varchar(100) DEFAULT NULL,
  `views` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `builds`
--

INSERT INTO `builds` (`build_id`, `user_id`, `gun_id`, `community_id`, `title`, `share_code`, `views`) VALUES
(11, 1, 1, 1, 'AK-47 BR Beam', 'CODM-AK47-001', 241),
(12, 2, 2, 1, 'DR-H Respawn Flex', 'CODM-DRH-002', 185),
(13, 3, 3, 1, 'Kilo 141 Ranked All-Rounder', 'CODM-KILO-003', 310),
(14, 3, 7, 1, 'QQ9 Fast Aggro SMG', 'CODM-QQ9-004', 423),
(15, 2, 9, 1, 'PP19 Bizon Objective Hold', 'CODM-BIZON-005', 165),
(16, 1, 13, 1, 'Holger 26 Anchor Control', 'CODM-HOLGER-006', 215),
(17, 3, 19, 1, 'KRM 262 Close-Range Pump', 'CODM-KRM-007', 290),
(18, 2, 25, 1, 'DL Q33 SnD Quickscope', 'CODM-DLQ33-008', 375),
(19, 1, 26, 1, 'Locus Mobility Sniper', 'CODM-LOCUS-009', 198),
(20, 3, 31, 1, 'SKS Two-Tap Marksman', 'CODM-SKS-010', 154),
(21, 2, 13, 1, 'ok_BR', 'FORS_OO', 1);

-- --------------------------------------------------------

--
-- Table structure for table `build_attachments`
--

CREATE TABLE `build_attachments` (
  `build_id` int(11) NOT NULL,
  `attachment_id` int(11) NOT NULL,
  `slot_name` enum('Muzzle','Barrel','Optic','Stock','Perk','Laser','Underbarrel','Ammunition','Rear Grip') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `build_attachments`
--

INSERT INTO `build_attachments` (`build_id`, `attachment_id`, `slot_name`) VALUES
(11, 1, 'Muzzle'),
(13, 1, 'Muzzle'),
(14, 1, 'Muzzle'),
(17, 1, 'Muzzle'),
(21, 1, 'Muzzle'),
(12, 2, 'Muzzle'),
(15, 2, 'Muzzle'),
(16, 2, 'Muzzle'),
(20, 2, 'Muzzle'),
(11, 3, 'Barrel'),
(15, 3, 'Barrel'),
(13, 4, 'Barrel'),
(14, 4, 'Barrel'),
(15, 5, 'Optic'),
(16, 5, 'Optic'),
(20, 5, 'Optic'),
(21, 5, 'Optic'),
(11, 7, 'Stock'),
(13, 7, 'Stock'),
(14, 7, 'Stock'),
(16, 7, 'Stock'),
(17, 7, 'Stock'),
(18, 7, 'Stock'),
(12, 8, 'Stock'),
(15, 8, 'Stock'),
(19, 8, 'Stock'),
(20, 8, 'Stock'),
(11, 9, 'Underbarrel'),
(16, 9, 'Underbarrel'),
(12, 10, 'Underbarrel'),
(17, 10, 'Underbarrel'),
(21, 10, 'Underbarrel'),
(12, 11, 'Ammunition'),
(13, 11, 'Ammunition'),
(14, 11, 'Ammunition'),
(17, 11, 'Ammunition'),
(18, 11, 'Ammunition'),
(19, 11, 'Ammunition'),
(20, 11, 'Ammunition'),
(11, 12, 'Rear Grip'),
(12, 12, 'Rear Grip'),
(13, 12, 'Rear Grip'),
(14, 12, 'Rear Grip'),
(15, 12, 'Rear Grip'),
(16, 12, 'Rear Grip'),
(17, 12, 'Rear Grip'),
(18, 12, 'Rear Grip'),
(19, 12, 'Rear Grip'),
(20, 12, 'Rear Grip'),
(21, 12, 'Rear Grip'),
(18, 13, 'Perk'),
(19, 14, 'Perk');

--
-- Triggers `build_attachments`
--
DELIMITER $$
CREATE TRIGGER `trg_max_5_attachments_insert` BEFORE INSERT ON `build_attachments` FOR EACH ROW BEGIN
  IF (
    SELECT COUNT(*)
    FROM `build_attachments`
    WHERE `build_id` = NEW.`build_id`
  ) >= 5 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A build can only have up to 5 attachments.';
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `communities`
--

CREATE TABLE `communities` (
  `community_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `communities`
--

INSERT INTO `communities` (`community_id`, `name`, `created_at`) VALUES
(1, 'codM', '2026-12-11 00:43:48');

-- --------------------------------------------------------

--
-- Table structure for table `community_joined_user`
--

CREATE TABLE `community_joined_user` (
  `community_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `role` enum('creator','moderator','member') NOT NULL DEFAULT 'member'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `community_joined_user`
--

INSERT INTO `community_joined_user` (`community_id`, `user_id`, `role`) VALUES
(1, 1, 'creator'),
(1, 2, 'moderator'),
(1, 3, 'member');

-- --------------------------------------------------------

--
-- Table structure for table `favorite_builds`
--

CREATE TABLE `favorite_builds` (
  `user_id` int(11) NOT NULL,
  `build_id` int(11) NOT NULL,
  `saved_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `favorite_builds`
--

INSERT INTO `favorite_builds` (`user_id`, `build_id`, `saved_at`) VALUES
(2, 11, '2026-12-11 01:42:06'),
(2, 13, '2026-12-11 01:42:06'),
(2, 15, '2026-12-11 01:42:06'),
(3, 11, '2026-12-11 01:42:06'),
(3, 12, '2026-12-11 01:42:06'),
(3, 14, '2026-12-11 01:42:06');

-- --------------------------------------------------------

--
-- Table structure for table `guns`
--

CREATE TABLE `guns` (
  `gun_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `gun_type` enum('Assault','SMG','LMG','Shotgun','Sniper','Marksman') NOT NULL,
  `damage` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `guns`
--

INSERT INTO `guns` (`gun_id`, `name`, `gun_type`, `damage`) VALUES
(1, 'AK-47', 'Assault', 33),
(2, 'DR-H', 'Assault', 32),
(3, 'Kilo 141', 'Assault', 29),
(4, 'M13', 'Assault', 24),
(5, 'BAL-27', 'Assault', 28),
(6, 'Oden', 'Assault', 48),
(7, 'QQ9', 'SMG', 25),
(8, 'Fennec', 'SMG', 23),
(9, 'PP19 Bizon', 'SMG', 26),
(10, 'RUS-79U', 'SMG', 28),
(11, 'Switchblade X9', 'SMG', 26),
(12, 'CX-9', 'SMG', 24),
(13, 'Holger 26', 'LMG', 31),
(14, 'RPD', 'LMG', 31),
(15, 'S36', 'LMG', 30),
(16, 'Chopper', 'LMG', 25),
(17, 'M4LMG', 'LMG', 32),
(18, 'PKM', 'LMG', 33),
(19, 'KRM 262', 'Shotgun', 36),
(20, 'BY15', 'Shotgun', 35),
(21, 'HS0405', 'Shotgun', 39),
(22, 'R9-0', 'Shotgun', 17),
(23, 'Echo', 'Shotgun', 21),
(24, 'Striker', 'Shotgun', 17),
(25, 'DL Q33', 'Sniper', 80),
(26, 'Locus', 'Sniper', 95),
(27, 'SVD', 'Sniper', 78),
(28, 'Rytec AMR', 'Sniper', 80),
(29, 'Arctic.50', 'Sniper', 83),
(30, 'XPR-50', 'Sniper', 80),
(31, 'SKS', 'Marksman', 60),
(32, 'MK2', 'Marksman', 80),
(33, 'SP-R 208', 'Marksman', 72),
(34, 'Kilo Bolt-Action', 'Marksman', 85),
(35, 'Type 63', 'Marksman', 62),
(36, 'SO-14', 'Marksman', 58);

-- --------------------------------------------------------

--
-- Table structure for table `gun_attachments`
--

CREATE TABLE `gun_attachments` (
  `gun_id` int(11) NOT NULL,
  `attachment_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `gun_attachments`
--

INSERT INTO `gun_attachments` (`gun_id`, `attachment_id`) VALUES
(1, 1),
(1, 2),
(1, 3),
(1, 4),
(1, 5),
(1, 6),
(1, 7),
(1, 8),
(1, 9),
(1, 10),
(1, 11),
(1, 12),
(1, 13),
(1, 14),
(2, 1),
(2, 2),
(2, 3),
(2, 4),
(2, 5),
(2, 6),
(2, 7),
(2, 8),
(2, 9),
(2, 10),
(2, 11),
(2, 12),
(2, 13),
(2, 14),
(3, 1),
(3, 2),
(3, 3),
(3, 4),
(3, 5),
(3, 6),
(3, 7),
(3, 8),
(3, 9),
(3, 10),
(3, 11),
(3, 12),
(3, 13),
(3, 14),
(4, 1),
(4, 2),
(4, 3),
(4, 4),
(4, 5),
(4, 6),
(4, 7),
(4, 8),
(4, 9),
(4, 10),
(4, 11),
(4, 12),
(4, 13),
(4, 14),
(5, 1),
(5, 2),
(5, 3),
(5, 4),
(5, 5),
(5, 6),
(5, 7),
(5, 8),
(5, 9),
(5, 10),
(5, 11),
(5, 12),
(5, 13),
(5, 14),
(6, 1),
(6, 2),
(6, 3),
(6, 4),
(6, 5),
(6, 6),
(6, 7),
(6, 8),
(6, 9),
(6, 10),
(6, 11),
(6, 12),
(6, 13),
(6, 14),
(7, 1),
(7, 2),
(7, 3),
(7, 4),
(7, 5),
(7, 6),
(7, 7),
(7, 8),
(7, 9),
(7, 10),
(7, 11),
(7, 12),
(7, 13),
(7, 14),
(8, 1),
(8, 2),
(8, 3),
(8, 4),
(8, 5),
(8, 6),
(8, 7),
(8, 8),
(8, 9),
(8, 10),
(8, 11),
(8, 12),
(8, 13),
(8, 14),
(9, 1),
(9, 2),
(9, 3),
(9, 4),
(9, 5),
(9, 6),
(9, 7),
(9, 8),
(9, 9),
(9, 10),
(9, 11),
(9, 12),
(9, 13),
(9, 14),
(10, 1),
(10, 2),
(10, 3),
(10, 4),
(10, 5),
(10, 6),
(10, 7),
(10, 8),
(10, 9),
(10, 10),
(10, 11),
(10, 12),
(10, 13),
(10, 14),
(11, 1),
(11, 2),
(11, 3),
(11, 4),
(11, 5),
(11, 6),
(11, 7),
(11, 8),
(11, 9),
(11, 10),
(11, 11),
(11, 12),
(11, 13),
(11, 14),
(12, 1),
(12, 2),
(12, 3),
(12, 4),
(12, 5),
(12, 6),
(12, 7),
(12, 8),
(12, 9),
(12, 10),
(12, 11),
(12, 12),
(12, 13),
(12, 14),
(13, 1),
(13, 2),
(13, 3),
(13, 4),
(13, 5),
(13, 6),
(13, 7),
(13, 8),
(13, 9),
(13, 10),
(13, 11),
(13, 12),
(13, 13),
(13, 14),
(14, 1),
(14, 2),
(14, 3),
(14, 4),
(14, 5),
(14, 6),
(14, 7),
(14, 8),
(14, 9),
(14, 10),
(14, 11),
(14, 12),
(14, 13),
(14, 14),
(15, 1),
(15, 2),
(15, 3),
(15, 4),
(15, 5),
(15, 6),
(15, 7),
(15, 8),
(15, 9),
(15, 10),
(15, 11),
(15, 12),
(15, 13),
(15, 14),
(16, 1),
(16, 2),
(16, 3),
(16, 4),
(16, 5),
(16, 6),
(16, 7),
(16, 8),
(16, 9),
(16, 10),
(16, 11),
(16, 12),
(16, 13),
(16, 14),
(17, 1),
(17, 2),
(17, 3),
(17, 4),
(17, 5),
(17, 6),
(17, 7),
(17, 8),
(17, 9),
(17, 10),
(17, 11),
(17, 12),
(17, 13),
(17, 14),
(18, 1),
(18, 2),
(18, 3),
(18, 4),
(18, 5),
(18, 6),
(18, 7),
(18, 8),
(18, 9),
(18, 10),
(18, 11),
(18, 12),
(18, 13),
(18, 14),
(19, 1),
(19, 5),
(19, 7),
(19, 10),
(19, 11),
(19, 12),
(19, 13),
(19, 14),
(20, 1),
(20, 5),
(20, 7),
(20, 10),
(20, 11),
(20, 12),
(20, 13),
(20, 14),
(21, 1),
(21, 5),
(21, 7),
(21, 10),
(21, 11),
(21, 12),
(21, 13),
(21, 14),
(22, 1),
(22, 5),
(22, 7),
(22, 10),
(22, 11),
(22, 12),
(22, 13),
(22, 14),
(23, 1),
(23, 5),
(23, 7),
(23, 10),
(23, 11),
(23, 12),
(23, 13),
(23, 14),
(24, 1),
(24, 5),
(24, 7),
(24, 10),
(24, 11),
(24, 12),
(24, 13),
(24, 14),
(25, 5),
(25, 7),
(25, 8),
(25, 11),
(25, 12),
(25, 13),
(25, 14),
(26, 5),
(26, 7),
(26, 8),
(26, 11),
(26, 12),
(26, 13),
(26, 14),
(27, 5),
(27, 7),
(27, 8),
(27, 11),
(27, 12),
(27, 13),
(27, 14),
(28, 5),
(28, 7),
(28, 8),
(28, 11),
(28, 12),
(28, 13),
(28, 14),
(29, 5),
(29, 7),
(29, 8),
(29, 11),
(29, 12),
(29, 13),
(29, 14),
(30, 5),
(30, 7),
(30, 8),
(30, 11),
(30, 12),
(30, 13),
(30, 14),
(31, 1),
(31, 2),
(31, 3),
(31, 4),
(31, 5),
(31, 6),
(31, 7),
(31, 8),
(31, 9),
(31, 10),
(31, 11),
(31, 12),
(31, 13),
(31, 14),
(32, 1),
(32, 2),
(32, 3),
(32, 4),
(32, 5),
(32, 6),
(32, 7),
(32, 8),
(32, 9),
(32, 10),
(32, 11),
(32, 12),
(32, 13),
(32, 14),
(33, 1),
(33, 2),
(33, 3),
(33, 4),
(33, 5),
(33, 6),
(33, 7),
(33, 8),
(33, 9),
(33, 10),
(33, 11),
(33, 12),
(33, 13),
(33, 14),
(34, 1),
(34, 2),
(34, 3),
(34, 4),
(34, 5),
(34, 6),
(34, 7),
(34, 8),
(34, 9),
(34, 10),
(34, 11),
(34, 12),
(34, 13),
(34, 14),
(35, 1),
(35, 2),
(35, 3),
(35, 4),
(35, 5),
(35, 6),
(35, 7),
(35, 8),
(35, 9),
(35, 10),
(35, 11),
(35, 12),
(35, 13),
(35, 14),
(36, 1),
(36, 2),
(36, 3),
(36, 4),
(36, 5),
(36, 6),
(36, 7),
(36, 8),
(36, 9),
(36, 10),
(36, 11),
(36, 12),
(36, 13),
(36, 14);

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `review_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `build_id` int(11) NOT NULL,
  `rating` tinyint(4) NOT NULL CHECK (`rating` between 1 and 5),
  `comment` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `reviews`
--

INSERT INTO `reviews` (`review_id`, `user_id`, `build_id`, `rating`, `comment`) VALUES
(2, 2, 11, 5, 'Super consistent recoil control at mid-to-long range.'),
(3, 3, 11, 5, 'Carries hard in BR and still handles cleanly up close.'),
(4, 2, 12, 4, 'Solid respawn flex setup; mag size feels good for aggressive pushes.'),
(5, 3, 12, 4, 'Snappy ADS and strong two-tap potential when hitting upper chest.'),
(6, 2, 13, 5, 'Easy to recommend for ranked—balanced mobility and beam accuracy.'),
(7, 3, 13, 4, 'Very reliable across modes; might swap grip depending on map.'),
(8, 2, 14, 4, 'Fast strafe and sprint-to-fire; shreds tight corners.'),
(9, 3, 14, 5, 'My go-to rush SMG build when playing fast hardpoint.'),
(10, 2, 15, 4, 'Great objective holding setup with forgiving magazine capacity.'),
(11, 3, 15, 4, 'Smooth control on objectives, slightly slower in snap duels.'),
(12, 2, 11, 5, 'Super consistent recoil control at mid-to-long range.'),
(13, 3, 11, 5, 'Carries hard in BR and still handles cleanly up close.'),
(14, 2, 12, 4, 'Solid respawn flex setup; mag size feels good for aggressive pushes.'),
(15, 3, 12, 4, 'Snappy ADS and strong two-tap potential when hitting upper chest.'),
(16, 2, 13, 5, 'Easy to recommend for ranked—balanced mobility and beam accuracy.'),
(17, 3, 13, 4, 'Very reliable across modes; might swap grip depending on map.'),
(18, 2, 14, 4, 'Fast strafe and sprint-to-fire; shreds tight corners.'),
(19, 3, 14, 5, 'My go-to rush SMG build when playing fast hardpoint.'),
(20, 2, 15, 4, 'Great objective holding setup with forgiving magazine capacity.'),
(21, 3, 15, 4, 'Smooth control on objectives, slightly slower in snap duels.');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `attachments`
--
ALTER TABLE `attachments`
  ADD PRIMARY KEY (`attachment_id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `builds`
--
ALTER TABLE `builds`
  ADD PRIMARY KEY (`build_id`),
  ADD UNIQUE KEY `share_code` (`share_code`),
  ADD KEY `fk_builds_user` (`user_id`),
  ADD KEY `fk_builds_gun` (`gun_id`),
  ADD KEY `fk_builds_community` (`community_id`);

--
-- Indexes for table `build_attachments`
--
ALTER TABLE `build_attachments`
  ADD PRIMARY KEY (`build_id`,`slot_name`),
  ADD KEY `fk_ba_attachment` (`attachment_id`);

--
-- Indexes for table `communities`
--
ALTER TABLE `communities`
  ADD PRIMARY KEY (`community_id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `community_joined_user`
--
ALTER TABLE `community_joined_user`
  ADD PRIMARY KEY (`community_id`,`user_id`),
  ADD KEY `fk_cm_user` (`user_id`);

--
-- Indexes for table `favorite_builds`
--
ALTER TABLE `favorite_builds`
  ADD PRIMARY KEY (`user_id`,`build_id`),
  ADD KEY `fk_fav_build` (`build_id`);

--
-- Indexes for table `guns`
--
ALTER TABLE `guns`
  ADD PRIMARY KEY (`gun_id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `gun_attachments`
--
ALTER TABLE `gun_attachments`
  ADD PRIMARY KEY (`gun_id`,`attachment_id`),
  ADD KEY `fk_ga_attachment` (`attachment_id`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`review_id`),
  ADD KEY `fk_reviews_user` (`user_id`),
  ADD KEY `fk_reviews_build` (`build_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `attachments`
--
ALTER TABLE `attachments`
  MODIFY `attachment_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `builds`
--
ALTER TABLE `builds`
  MODIFY `build_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `communities`
--
ALTER TABLE `communities`
  MODIFY `community_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `guns`
--
ALTER TABLE `guns`
  MODIFY `gun_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=37;

--
-- AUTO_INCREMENT for table `reviews`
--
ALTER TABLE `reviews`
  MODIFY `review_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `builds`
--
ALTER TABLE `builds`
  ADD CONSTRAINT `fk_builds_community` FOREIGN KEY (`community_id`) REFERENCES `communities` (`community_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_builds_gun` FOREIGN KEY (`gun_id`) REFERENCES `guns` (`gun_id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_builds_user` FOREIGN KEY (`user_id`) REFERENCES `codmobile_users`.`users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `build_attachments`
--
ALTER TABLE `build_attachments`
  ADD CONSTRAINT `fk_ba_attachment` FOREIGN KEY (`attachment_id`) REFERENCES `attachments` (`attachment_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ba_build` FOREIGN KEY (`build_id`) REFERENCES `builds` (`build_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `community_joined_user`
--
ALTER TABLE `community_joined_user`
  ADD CONSTRAINT `fk_cm_community` FOREIGN KEY (`community_id`) REFERENCES `communities` (`community_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_cm_user` FOREIGN KEY (`user_id`) REFERENCES `codmobile_users`.`users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `favorite_builds`
--
ALTER TABLE `favorite_builds`
  ADD CONSTRAINT `fk_fav_build` FOREIGN KEY (`build_id`) REFERENCES `builds` (`build_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fav_user` FOREIGN KEY (`user_id`) REFERENCES `codmobile_users`.`users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `gun_attachments`
--
ALTER TABLE `gun_attachments`
  ADD CONSTRAINT `fk_ga_attachment` FOREIGN KEY (`attachment_id`) REFERENCES `attachments` (`attachment_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ga_gun` FOREIGN KEY (`gun_id`) REFERENCES `guns` (`gun_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `fk_reviews_build` FOREIGN KEY (`build_id`) REFERENCES `builds` (`build_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_reviews_user` FOREIGN KEY (`user_id`) REFERENCES `codmobile_users`.`users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
