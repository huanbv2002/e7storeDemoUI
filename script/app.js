// Menu và tài khoản demo
const page = location.pathname.split('/').pop() || 'index.html'
$('nav a').filter(function () {
  return this.getAttribute('href') === (page === 'chi-tiet.html' ? 'san-pham.html' : page)
}).attr('aria-current', 'page')
$('#menu').click(function () {
  $('#nav').toggleClass('show-menu')
  $(this).attr('aria-expanded', $('#nav').hasClass('show-menu'))
})

const login = document.querySelector('#login')
function accountLabel() {
  const active = Boolean(sessionStorage.e7user)
  $('#account img').prop('hidden', active)
  $('#account span').prop('hidden', !active)
  $('footer a[href="dang-ky.html"]').prop('hidden', active)
}
accountLabel()
// Đồng bộ cả khi trình duyệt khôi phục trang bằng nút Quay lại.
window.addEventListener('pageshow', () => {
  accountLabel()
  if (sessionStorage.e7user && page === 'dang-ky.html') {
    location.replace('index.html')
    return
  }
  if (sessionStorage.e7LoginNotice) {
    sessionStorage.removeItem('e7LoginNotice')
    if (sessionStorage.e7user) notify('Đăng nhập thành công')
  }
})
$('#account').click(() => {
  if (!sessionStorage.e7user) return login.showModal()
  sessionStorage.removeItem('e7user')
  accountLabel()
})
$('.open').click(() => login.showModal())
$('.close').click(() => login.close())

// Chỉ lưu giá trị dẫn xuất của mật khẩu thử nghiệm.
async function derive(password, salt) {
  const encode = text => new TextEncoder().encode(text)
  const key = await crypto.subtle.importKey('raw', encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: encode(salt), iterations: 100000, hash: 'SHA-256'
  }, key, 256)
  return Array.from(new Uint8Array(bits)).join('-')
}
$('#register, #signin').submit(async function (event) {
  event.preventDefault()
  const status = $(this).find('[role=status]')
  const email = this.elements.email.value.trim().toLowerCase()
  const password = this.elements.password.value
  const key = 'e7:' + email
  if (!crypto.subtle) return status.text('Hãy mở bằng HTTPS hoặc localhost.')
  if (this.id === 'register') {
    if (password !== this.elements.repeat.value) return status.text('Mật khẩu nhập lại chưa khớp.')
    if (localStorage[key]) return status.text('Email đã đăng ký trên máy này.')
    const salt = crypto.randomUUID()
    localStorage[key] = JSON.stringify({salt, hash: await derive(password, salt)})
    status.text('Đăng ký thành công. Bạn có thể đăng nhập.')
  } else {
    const user = JSON.parse(localStorage[key] || 'null')
    if (!user || user.hash !== await derive(password, user.salt)) return status.text('Email hoặc mật khẩu chưa đúng.')
    sessionStorage.e7user = email
    accountLabel()
    status.text('')
    login.close()
    if (page === 'dang-ky.html') {
      sessionStorage.e7LoginNotice = '1'
      location.replace('index.html')
    } else {
      notify('Đăng nhập thành công')
    }
  }
  this.reset()
})
$('#contact').submit(function (event) {
  event.preventDefault()
  $(this).find('[role=status]').text('Đã kiểm tra thông tin thành công. Đây là bản dùng thử.')
  this.reset()
})
function notify(text) {
  $('#notice').stop(true,true).text(text).fadeIn(150).delay(1600).fadeOut()
}

// Danh sách và banner
const findCard = id => cards.find(c => c.id === Number(id))
const money = amount => amount.toLocaleString('vi-VN') + ' ₫'
const code = c => 'PC-' + String(c.id).padStart(6, '0')
const link = c => 'chi-tiet.html?id=' + c.id
const photo = c => `<span class="photo"><img src="images/cards/${c.id}.webp" alt="${c.name}"></span>`
function showCards(target, list) {
  $(target).html(list.map(c => `
    <article class="product"><div class="product-body">
      <a href="${link(c)}">${photo(c)}<h3>${c.name}</h3></a>
      <div class="price">${money(c.price)}<button data-add="${c.id}" aria-label="Thêm ${c.name} vào giỏ" title="Thêm vào giỏ hàng"></button></div>
    </div></article>`).join('') || '<p>Không tìm thấy thẻ.</p>')
}
if ($('#fan').length) {
  const slides = [[101,110,109],[117,127,92],[129,93,118]]
  slides.forEach((ids,i) => {
    $('<button>').attr('aria-label','Bộ thẻ ' + (i+1)).click(function () {
      $('#fan').html(ids.map(id => `<a href="${link(findCard(id))}">${photo(findCard(id))}</a>`).join(''))
      $(this).addClass('chosen').siblings().removeClass('chosen')
    }).appendTo('#dots')
  })
  $('#dots button').first().click()
  $('.slider-controls [data-step]').click(function () {
    const next = $('#dots .chosen').index() + Number(this.dataset.step)
    $('#dots button').eq((next + slides.length) % slides.length).click()
  })
  showCards('#featured', cards.slice(0,4))
}
function filterCards() {
  const term = $('#search').val().trim().toLowerCase()
  const list = cards.filter(c => (c.name + ' ' + code(c)).toLowerCase().includes(term))
  list.sort((a,b) => (a.price - b.price) * Number($('#sort').val()))
  showCards('#products', list)
}
if ($('#products').length) {
  filterCards()
  $('#search, #sort').on('input', filterCards)
}
if ($('#detail').length) {
  const c = findCard(new URLSearchParams(location.search).get('id')) || cards[0]
  $('#detail').html(`${photo(c)}<div><div class="eyebrow">${code(c)}</div>
    <h1>${c.name}</h1><h2>${money(c.price)}</h2>
    <p>Thẻ hồ sơ Epic Seven · Mẫu chân dung ${c.name}.</p>
    <p>Ảnh chỉ để xem trước. Thẻ được giao thủ công trong game theo Server và UID bạn nhập ở giỏ hàng.</p>
    <button class="btn gold" data-add="${c.id}">Thêm vào giỏ</button>
    <a class="graphic cart-link" href="gio-hang.html"><img src="images/ui/buttons/cart.webp" alt="Giỏ hàng"></a></div>`)
  showCards('#related',cards.filter(item => item !== c).slice(0,4))
}

// Mỗi mẫu chỉ cần thêm một lần cho cùng một UID.
let cart = JSON.parse(localStorage.e7cart || '[]').filter(findCard)
function renderCart() {
  localStorage.e7cart = JSON.stringify(cart)
  $('#count').text(cart.length)
  $('#order').toggle(cart.length > 0)
  $('#items').html(cart.map(findCard).map(c => `
    <div class="item">${photo(c)}<div><a href="${link(c)}">${c.name}</a><br>${money(c.price)}</div>
    <button data-remove="${c.id}">Xóa</button></div>`).join('') ||
    '<p>Giỏ hàng đang trống.</p><a href="san-pham.html">Chọn thẻ →</a>')
  $('#total').text(money(cart.reduce((sum,id) => sum + findCard(id).price,0)))
}
renderCart()
$(document).on('click','[data-add]',function () {
  const id = Number(this.dataset.add)
  if (cart.includes(id)) return notify('Thẻ này đã có trong giỏ')
  cart.push(id)
  renderCart()
  notify('Đã thêm ' + findCard(id).name + ' vào giỏ')
})
$(document).on('click','[data-remove]',function () {
  cart = cart.filter(id => id !== Number(this.dataset.remove))
  renderCart()
})
$('#order').submit(function (event) {
  event.preventDefault()
  cart = []
  renderCart()
  $('#items p').attr('role','status').text('Đặt hàng thử thành công. Không có giao dịch thật.')
})

