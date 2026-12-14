use Pixel
go

insert into Roles (RoleName)
values (N'Клиент'), (N'Менеджер'), (N'Администратор')
go

insert into OrderStatuses (StatusName)
values (N'Новый'), (N'В обработке'), (N'Готов к выдаче'), (N'Выдан'), (N'Отменен')
go

insert into Categories (CategoryName)
select distinct category
from ImportProducts
order by category
go

insert into Manufacturers (ManufacturerName)
select distinct maker
from ImportProducts
order by maker
go

insert into Suppliers (SupplierName)
select distinct supplier
from ImportProducts
order by supplier
go

insert into PickupPoints (Address)
select distinct adressPv
from ImportOrders
order by adressPv
go

insert into Users (FullName, Login, Password, RoleId)
select i.FIO, i.login, i.password, r.RoleId
from ImportUsers i
join Roles r on r.RoleName = i.role
go

insert into Products (ProductId, Article, ProductName, CategoryId, Description, ManufacturerId, SupplierId, Price, Unit, StockQuantity, Discount, PhotoPath)
select row_number() over (order by i.articul), i.articul, i.name, c.CategoryId, i.description, m.ManufacturerId, s.SupplierId, cast(replace(i.price, ',', '.') as decimal(10, 2)), i.amountUnit, cast(i.quantity as int), cast(replace(i.discount, ',', '.') as decimal(5, 2)), i.photo
from ImportProducts i
join Categories c on c.CategoryName = i.category
join Manufacturers m on m.ManufacturerName = i.maker
join Suppliers s on s.SupplierName = i.supplier
go

insert into Orders (OrderArticle, StatusId, PickupPointId, OrderDate, IssueDate)
select i.orderArticul, st.StatusId, p.PickupPointId, cast(i.orderDate as date), cast(i.deliveryDate as date)
from ImportOrders i
join OrderStatuses st on st.StatusName = i.orderStatus
join PickupPoints p on p.Address = i.adressPv
order by i.orderArticul
go

insert into OrderItems (OrderId, ProductId, Quantity)
select o.OrderId, p.ProductId, cast(i.amount as int)
from ImportOrderItems i
join Orders o on o.OrderArticle = i.orderArticul
join Products p on p.Article = i.productArticul
go

drop table ImportProducts
drop table ImportUsers
drop table ImportOrders
drop table ImportOrderItems
go