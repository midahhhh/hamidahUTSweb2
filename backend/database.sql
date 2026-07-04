-- SQL Database Schema for Crasco Shop UAS Project
-- Database: `online_store`

CREATE DATABASE IF NOT EXISTS `online_store`;
USE `online_store`;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL UNIQUE,
  `password` varchar(255) NOT NULL,
  `role` varchar(50) DEFAULT 'customer',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `users`
--
-- Passwords:
-- admin@crasco.com -> admin123
-- hamidah@crasco.com -> hamidah123
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`) VALUES
(1, 'Admin Crasco', 'admin@crasco.com', '$2b$10$SrGDowy.itBBbNwYcCezMeVjbENOU7/UgFKvvUEe4RPe1f.QF9oie', 'admin'),
(2, 'Hamidah Qudsiyiatun Nufus', 'hamidah@crasco.com', '$2b$10$sPLs1jEcQhnfprmfE8s81O3AXhKMwPBLbS45mAHyaTktTK6bszbaG', 'customer')
ON DUPLICATE KEY UPDATE `id`=`id`;

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE IF NOT EXISTS `products` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `price` int(11) NOT NULL,
  `image` text NOT NULL,
  `description` text DEFAULT NULL,
  `stock` int(11) NOT NULL DEFAULT 0,
  `category` varchar(50) DEFAULT 'MAN',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `name`, `price`, `image`, `description`, `stock`, `category`) VALUES
(1, 'Crasco Premium Oversize', 145000, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=500', 'Kaos katun premium dengan potongan oversize yang trendy.', 50, 'MAN'),
(2, 'Crasco Urban Hoodie', 275000, 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=500', 'Hoodie stylish dengan bahan fleece tebal dan lembut.', 30, 'WOMEN'),
(3, 'Crasco Chino Slim', 195000, 'https://images.unsplash.com/photo-1473966968600-fa804b86d30b?q=80&w=500', 'Celana chino slim-fit yang elastis dan nyaman.', 40, 'MAN'),
(4, 'Crasco Denim Jacket', 350000, 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?q=80&w=500', 'Jaket denim klasik dengan aksen modern.', 25, 'MAN')
ON DUPLICATE KEY UPDATE `id`=`id`;

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE IF NOT EXISTS `orders` (
  `id` varchar(50) NOT NULL,
  `user_id` int(11) NOT NULL,
  `cust_name` varchar(255) NOT NULL,
  `cust_address` text NOT NULL,
  `cust_phone` varchar(20) NOT NULL,
  `total_price` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `order_id` varchar(50) NOT NULL,
  `product_id` int(11) NOT NULL,
  `qty` int(11) NOT NULL,
  `price` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `order_id` (`order_id`),
  KEY `product_id` (`product_id`),
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
