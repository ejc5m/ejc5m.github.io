function getPackages(packagesUrl, callback) {
  var xhr = new XMLHttpRequest();
  xhr.open('GET', packagesUrl || './Packages', true);

  xhr.onreadystatechange = function () {
    if (xhr.readyState !== 4) return;
    if (xhr.status !== 200 && xhr.status !== 0) {
      callback(new Error('Failed to load Packages'), null);
      return;
    }

    var text = xhr.responseText.replace(/^\s+|\s+$/g, '');
    if (!text) {
      callback(null, []);
      return;
    }

    var blocks = text.split(/\n\s*\n/);
    var grouped = {};
    var order = [];

    for (var i = 0; i < blocks.length; i++) {
      var lines = blocks[i].split('\n');
      var raw = {};

      for (var j = 0; j < lines.length; j++) {
        var line = lines[j];
        if (/^\s/.test(line)) continue;

        var splitIndex = line.indexOf(':');
        if (splitIndex > -1) {
          var key = line.slice(0, splitIndex).replace(/^\s+|\s+$/g, '');
          var val = line.slice(splitIndex + 1).replace(/^\s+|\s+$/g, '');
          raw[key] = val;
        }
      }

      var id = raw.Package || '';
      if (!id) continue;

      var rawSection = raw.Section || 'Tweaks';
      var sectionFile = rawSection.replace(/\s+/g, '_');

      if (!grouped[id]) {
        grouped[id] = {
          id: id,
          name: raw.Name || id,
          section: rawSection.replace(/_/g, ' '),
          icon: './icons/' + id + '.png',
          fallbackIcon: './section-icons/' + sectionFile + '.png',
          entries: []
        };
        order.push(grouped[id]);
      }

      if (raw.Version) {
        grouped[id].entries.push({
          version: raw.Version,
          arch: raw.Architecture || ''
        });
      }
    }

    callback(null, order);
  };

  xhr.send();
}

function renderPackageList() {
  var listElement = document.getElementById('tweak-list-items');
  if (!listElement) return;

  getPackages('./Packages', function (err, packages) {
    if (err) {
      listElement.innerHTML = '<li>Failed to load packages.</li>';
      return;
    }

    listElement.innerHTML = '';

    for (var i = 0; i < packages.length; i++) {
      var pkg = packages[i];
      var li = document.createElement('li');
      li.className = 'package-item';

      var rowDiv = document.createElement('div');
      rowDiv.className = 'package-row';

      var img = document.createElement('img');
      img.className = 'package-icon';
      img.src = pkg.icon;
      img.alt = pkg.name;
      img.width = 40;
      img.height = 40;

      (function (imageEl, fallback) {
        imageEl.onerror = function () {
          imageEl.onerror = null;
          imageEl.src = fallback;
        };
      })(img, pkg.fallbackIcon);

      var textSpan = document.createElement('span');
      textSpan.className = 'package-title';

      if (pkg.entries.length > 1) {
        textSpan.appendChild(document.createTextNode(pkg.name + ' '));

        var toggleBtn = document.createElement('span');
        toggleBtn.className = 'version-toggle';
        var arrowSpan = document.createElement('span');
        arrowSpan.appendChild(document.createTextNode('\u25B8'));
        toggleBtn.appendChild(document.createTextNode('(multiple versions) '));
        toggleBtn.appendChild(arrowSpan);
        textSpan.appendChild(toggleBtn);

        var subList = document.createElement('ul');
        subList.className = 'version-sublist';
        subList.style.display = 'none';

        for (var v = 0; v < pkg.entries.length; v++) {
          var item = pkg.entries[v];
          var label = 'v' + item.version + (item.arch ? ' (' + item.arch + ')' : '');
          var vLi = document.createElement('li');
          vLi.appendChild(document.createTextNode(label));
          subList.appendChild(vLi);
        }

        (function (row, sub, arrow) {
          row.style.cursor = 'pointer';
          row.onclick = function () {
            var isHidden = sub.style.display === 'none';
            sub.style.display = isHidden ? 'block' : 'none';
            arrow.innerHTML = isHidden ? '\u25BE' : '\u25B8';
          };
        })(rowDiv, subList, arrowSpan);

        rowDiv.appendChild(img);
        rowDiv.appendChild(textSpan);
        li.appendChild(rowDiv);
        li.appendChild(subList);
      } else {
        var single = pkg.entries[0];
        var singleText = single
          ? ' (v' + single.version + (single.arch ? ', ' + single.arch : '') + ')'
          : '';
        textSpan.appendChild(document.createTextNode(pkg.name + singleText));
        rowDiv.appendChild(img);
        rowDiv.appendChild(textSpan);
        li.appendChild(rowDiv);
      }

      listElement.appendChild(li);
    }
  });
}

window.onload = function () {
  renderPackageList();
};
