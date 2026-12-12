-- phpMyAdmin SQL Dump
-- version 4.8.5
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 11, 2026 at 11:10 AM
-- Server version: 10.1.38-MariaDB
-- PHP Version: 7.1.27

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET AUTOCOMMIT = 0;
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `ffyp`
--

-- --------------------------------------------------------

--
-- Table structure for table `departments`
--

CREATE TABLE `departments` (
  `id` int(11) NOT NULL,
  `name` varchar(120) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

--
-- Dumping data for table `departments`
--

INSERT INTO `departments` (`id`, `name`, `createdAt`, `updatedAt`) VALUES
(1, 'Information Technology', '2026-12-09 18:10:17', '2026-12-09 18:10:17');

-- --------------------------------------------------------

--
-- Table structure for table `messages`
--

CREATE TABLE `messages` (
  `id` int(11) NOT NULL,
  `projectId` int(11) NOT NULL,
  `senderId` int(11) NOT NULL,
  `recipientId` int(11) NOT NULL,
  `body` text NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

-- --------------------------------------------------------

--
-- Table structure for table `options`
--

CREATE TABLE `options` (
  `id` int(11) NOT NULL,
  `name` varchar(120) NOT NULL,
  `departmentId` int(11) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

--
-- Dumping data for table `options`
--

INSERT INTO `options` (`id`, `name`, `departmentId`, `createdAt`, `updatedAt`) VALUES
(1, 'Software Development', 1, '2026-12-09 18:10:17', '2026-12-09 18:10:17');

-- --------------------------------------------------------

--
-- Table structure for table `projectassignments`
--

CREATE TABLE `projectassignments` (
  `id` int(11) NOT NULL,
  `projectId` int(11) NOT NULL,
  `supervisorId` int(11) NOT NULL,
  `assignedBy` int(11) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

-- --------------------------------------------------------

--
-- Table structure for table `projectfiles`
--

CREATE TABLE `projectfiles` (
  `id` int(11) NOT NULL,
  `projectId` int(11) NOT NULL,
  `uploadedBy` int(11) NOT NULL,
  `originalName` varchar(255) NOT NULL,
  `storedName` varchar(255) NOT NULL,
  `fileType` varchar(40) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

-- --------------------------------------------------------

--
-- Table structure for table `projectreviews`
--

CREATE TABLE `projectreviews` (
  `id` int(11) NOT NULL,
  `projectId` int(11) NOT NULL,
  `reviewerId` int(11) NOT NULL,
  `decision` enum('pending','approved','changes_requested','rejected') DEFAULT 'pending',
  `comments` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

-- --------------------------------------------------------

--
-- Table structure for table `projects`
--

CREATE TABLE `projects` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `abstract` text NOT NULL,
  `problemStatement` text NOT NULL,
  `proposedSolution` text NOT NULL,
  `objectives` text NOT NULL,
  `status` enum('submitted','under_review','changes_requested','approved','rejected','completed') DEFAULT 'submitted',
  `studentId` int(11) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

--
-- Dumping data for table `projects`
--

INSERT INTO `projects` (`id`, `title`, `abstract`, `problemStatement`, `proposedSolution`, `objectives`, `status`, `studentId`, `createdAt`, `updatedAt`) VALUES
(1, 'College Library Management System', 'A web based system to manage library books, borrowing and returns.', 'Manual library records make it difficult to track books and borrowing history.', 'Develop a centralized library management application.', 'Manage books, record borrowing, track returns and generate reports.', 'approved', 1, '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(2, 'shop', 'ytudsiaop[', 'gdhsjkal;dfuyugreriew', 'qwufdyufidsuaw', 'eriuwoewpqueew', 'submitted', 2, '2026-12-09 18:24:48', '2026-12-09 18:24:48');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` int(11) NOT NULL,
  `name` varchar(40) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `createdAt`, `updatedAt`) VALUES
(1, 'Admin', '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(2, 'Student', '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(3, 'Supervisor', '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(4, 'Program Coordinator', '2026-12-09 18:10:17', '2026-12-09 18:10:17');

-- --------------------------------------------------------

--
-- Table structure for table `similaritychecks`
--

CREATE TABLE `similaritychecks` (
  `id` int(11) NOT NULL,
  `projectId` int(11) NOT NULL,
  `comparedProjectId` int(11) NOT NULL,
  `score` float NOT NULL,
  `matchingTerms` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

CREATE TABLE `students` (
  `id` int(11) NOT NULL,
  `registrationNumber` varchar(50) NOT NULL,
  `userId` int(11) NOT NULL,
  `departmentId` int(11) NOT NULL,
  `optionId` int(11) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`id`, `registrationNumber`, `userId`, `departmentId`, `optionId`, `createdAt`, `updatedAt`) VALUES
(1, '24RP00001', 4, 1, 1, '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(2, '24RP1234', 5, 1, 1, '2026-12-09 18:23:20', '2026-12-09 18:23:20');

-- --------------------------------------------------------

--
-- Table structure for table `supervisors`
--

CREATE TABLE `supervisors` (
  `id` int(11) NOT NULL,
  `staffNumber` varchar(50) NOT NULL,
  `userId` int(11) NOT NULL,
  `departmentId` int(11) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

--
-- Dumping data for table `supervisors`
--

INSERT INTO `supervisors` (`id`, `staffNumber`, `userId`, `departmentId`, `createdAt`, `updatedAt`) VALUES
(1, 'STAFF001', 3, 1, '2026-12-09 18:10:17', '2026-12-09 18:10:17');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `fullName` varchar(150) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `roleId` int(11) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `fullName`, `email`, `password`, `roleId`, `createdAt`, `updatedAt`) VALUES
(1, 'Portal Administrator', 'admin@rpmusanze.rp', '$2a$12$NV8ULPiWI/Z5LMzZqClfg.gNjndeXdummxRRx.R1zpQ.bb6iGFMcO', 1, '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(2, 'Program Coordinator', 'coordinator@rpmusanze.rp', '$2a$12$NV8ULPiWI/Z5LMzZqClfg.gNjndeXdummxRRx.R1zpQ.bb6iGFMcO', 4, '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(3, 'Peter Supervisor', 'peter@rpmusanze.rp', '$2a$12$NV8ULPiWI/Z5LMzZqClfg.gNjndeXdummxRRx.R1zpQ.bb6iGFMcO', 3, '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(4, 'Demo Student', 'student@rpmusanze.rp', '$2a$12$NV8ULPiWI/Z5LMzZqClfg.gNjndeXdummxRRx.R1zpQ.bb6iGFMcO', 2, '2026-12-09 18:10:17', '2026-12-09 18:10:17'),
(5, 'paul uwizeyimana', 'marc@gmail.com', '$2a$12$pYkuwY15Hclj/DJO5AhD/emb50fTiE7kQn2TbezTn.mN0GJmuFCXS', 2, '2026-12-09 18:23:20', '2026-12-09 18:23:20');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `departments`
--
ALTER TABLE `departments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `projectId` (`projectId`);

--
-- Indexes for table `options`
--
ALTER TABLE `options`
  ADD PRIMARY KEY (`id`),
  ADD KEY `departmentId` (`departmentId`);

--
-- Indexes for table `projectassignments`
--
ALTER TABLE `projectassignments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `projectId` (`projectId`),
  ADD KEY `supervisorId` (`supervisorId`);

--
-- Indexes for table `projectfiles`
--
ALTER TABLE `projectfiles`
  ADD PRIMARY KEY (`id`),
  ADD KEY `projectId` (`projectId`);

--
-- Indexes for table `projectreviews`
--
ALTER TABLE `projectreviews`
  ADD PRIMARY KEY (`id`),
  ADD KEY `projectId` (`projectId`);

--
-- Indexes for table `projects`
--
ALTER TABLE `projects`
  ADD PRIMARY KEY (`id`),
  ADD KEY `studentId` (`studentId`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `similaritychecks`
--
ALTER TABLE `similaritychecks`
  ADD PRIMARY KEY (`id`),
  ADD KEY `projectId` (`projectId`);

--
-- Indexes for table `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `registrationNumber` (`registrationNumber`),
  ADD UNIQUE KEY `userId` (`userId`),
  ADD KEY `departmentId` (`departmentId`),
  ADD KEY `optionId` (`optionId`);

--
-- Indexes for table `supervisors`
--
ALTER TABLE `supervisors`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `staffNumber` (`staffNumber`),
  ADD UNIQUE KEY `userId` (`userId`),
  ADD KEY `departmentId` (`departmentId`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `roleId` (`roleId`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `departments`
--
ALTER TABLE `departments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `messages`
--
ALTER TABLE `messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `options`
--
ALTER TABLE `options`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `projectassignments`
--
ALTER TABLE `projectassignments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `projectfiles`
--
ALTER TABLE `projectfiles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `projectreviews`
--
ALTER TABLE `projectreviews`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `projects`
--
ALTER TABLE `projects`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `similaritychecks`
--
ALTER TABLE `similaritychecks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `students`
--
ALTER TABLE `students`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `supervisors`
--
ALTER TABLE `supervisors`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `messages`
--
ALTER TABLE `messages`
  ADD CONSTRAINT `messages_ibfk_1` FOREIGN KEY (`projectId`) REFERENCES `projects` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `options`
--
ALTER TABLE `options`
  ADD CONSTRAINT `options_ibfk_1` FOREIGN KEY (`departmentId`) REFERENCES `departments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `projectassignments`
--
ALTER TABLE `projectassignments`
  ADD CONSTRAINT `projectassignments_ibfk_1` FOREIGN KEY (`projectId`) REFERENCES `projects` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `projectassignments_ibfk_2` FOREIGN KEY (`supervisorId`) REFERENCES `supervisors` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `projectfiles`
--
ALTER TABLE `projectfiles`
  ADD CONSTRAINT `projectfiles_ibfk_1` FOREIGN KEY (`projectId`) REFERENCES `projects` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `projectreviews`
--
ALTER TABLE `projectreviews`
  ADD CONSTRAINT `projectreviews_ibfk_1` FOREIGN KEY (`projectId`) REFERENCES `projects` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `projects`
--
ALTER TABLE `projects`
  ADD CONSTRAINT `projects_ibfk_1` FOREIGN KEY (`studentId`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `similaritychecks`
--
ALTER TABLE `similaritychecks`
  ADD CONSTRAINT `similaritychecks_ibfk_1` FOREIGN KEY (`projectId`) REFERENCES `projects` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `students`
--
ALTER TABLE `students`
  ADD CONSTRAINT `students_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `students_ibfk_2` FOREIGN KEY (`departmentId`) REFERENCES `departments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `students_ibfk_3` FOREIGN KEY (`optionId`) REFERENCES `options` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `supervisors`
--
ALTER TABLE `supervisors`
  ADD CONSTRAINT `supervisors_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `supervisors_ibfk_2` FOREIGN KEY (`departmentId`) REFERENCES `departments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_ibfk_1` FOREIGN KEY (`roleId`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
