create database Pixel
go

use Pixel
go

create table Roles
(
	RoleId int identity(1, 1) not null,
	RoleName nvarchar(50) not null,
	constraint PK_Roles primary key (RoleId),
	constraint UQ_Roles_RoleName unique (RoleName)
)
go

create table Users
(
	UserId int identity(1, 1) not null,
	FullName nvarchar(100) not null,
	Login nvarchar(50) not null,
	Password nvarchar(50) not null,
	RoleId int not null,
	constraint PK_Users primary key (UserId),
	constraint UQ_Users_Login unique (Login),
	constraint FK_Users_Roles foreign key (RoleId) references Roles (RoleId)
)
go

create table Categories
(
	CategoryId int identity(1, 1) not null,
	CategoryName nvarchar(50) not null,
	constraint PK_Categories primary key (CategoryId),
	constraint UQ_Categories_CategoryName unique (CategoryName)
)
go

create table Manufacturers
(
	ManufacturerId int identity(1, 1) not null,
	ManufacturerName nvarchar(100) not null,
	constraint PK_Manufacturers primary key (ManufacturerId),
	constraint UQ_Manufacturers_ManufacturerName unique (ManufacturerName)
)
go

create table Suppliers
(
	SupplierId int identity(1, 1) not null,
	SupplierName nvarchar(100) not null,
	constraint PK_Suppliers primary key (SupplierId),
	constraint UQ_Suppliers_SupplierName unique (SupplierName)
)
go

create table Products
(
	ProductId int not null,
	Article nvarchar(20) not null,
	ProductName nvarchar(100) not null,
	CategoryId int not null,
	Description nvarchar(500) not null,
	ManufacturerId int not null,
	SupplierId int not null,
	Price decimal(10, 2) not null,
	Unit nvarchar(20) not null,
	StockQuantity int not null,
	Discount decimal(5, 2) not null,
	PhotoPath nvarchar(260) null,
	constraint PK_Products primary key (ProductId),
	constraint UQ_Products_Article unique (Article),
	constraint FK_Products_Categories foreign key (CategoryId) references Categories (CategoryId),
	constraint FK_Products_Manufacturers foreign key (ManufacturerId) references Manufacturers (ManufacturerId),
	constraint FK_Products_Suppliers foreign key (SupplierId) references Suppliers (SupplierId),
	constraint CK_Products_Price check (Price >= 0),
	constraint CK_Products_StockQuantity check (StockQuantity >= 0),
	constraint CK_Products_Discount check (Discount between 0 and 100)
)
go

create table OrderStatuses
(
	StatusId int identity(1, 1) not null,
	StatusName nvarchar(50) not null,
	constraint PK_OrderStatuses primary key (StatusId),
	constraint UQ_OrderStatuses_StatusName unique (StatusName)
)
go

create table PickupPoints
(
	PickupPointId int identity(1, 1) not null,
	Address nvarchar(200) not null,
	constraint PK_PickupPoints primary key (PickupPointId),
	constraint UQ_PickupPoints_Address unique (Address)
)
go

create table Orders
(
	OrderId int identity(1, 1) not null,
	OrderArticle nvarchar(20) not null,
	StatusId int not null,
	PickupPointId int not null,
	OrderDate date not null,
	IssueDate date not null,
	constraint PK_Orders primary key (OrderId),
	constraint UQ_Orders_OrderArticle unique (OrderArticle),
	constraint FK_Orders_OrderStatuses foreign key (StatusId) references OrderStatuses (StatusId),
	constraint FK_Orders_PickupPoints foreign key (PickupPointId) references PickupPoints (PickupPointId),
	constraint CK_Orders_IssueDate check (IssueDate >= OrderDate)
)
go

create table OrderItems
(
	OrderId int not null,
	ProductId int not null,
	Quantity int not null,
	constraint PK_OrderItems primary key (OrderId, ProductId),
	constraint FK_OrderItems_Orders foreign key (OrderId) references Orders (OrderId) on delete cascade,
	constraint FK_OrderItems_Products foreign key (ProductId) references Products (ProductId),
	constraint CK_OrderItems_Quantity check (Quantity > 0)
)
go

--imports
create table ImportProducts
(
	articul nvarchar(255) null,
	name nvarchar(255) null,
	category nvarchar(255) null,
	description nvarchar(255) null,
	maker nvarchar(255) null,
	supplier nvarchar(255) null,
	price nvarchar(255) null,
	amountUnit nvarchar(255) null,
	quantity nvarchar(255) null,
	discount nvarchar(255) null,
	photo nvarchar(255) null
)
go

create table ImportUsers
(
	FIO nvarchar(255) null,
	role nvarchar(255) null,
	login nvarchar(255) null,
	password nvarchar(255) null
)
go

create table ImportOrders
(
	orderArticul nvarchar(255) null,
	orderStatus nvarchar(255) null,
	adressPv nvarchar(255) null,
	orderDate nvarchar(255) null,
	deliveryDate nvarchar(255) null
)
go

create table ImportOrderItems
(
	orderArticul nvarchar(255) null,
	productArticul nvarchar(255) null,
	amount nvarchar(255) null
)
go